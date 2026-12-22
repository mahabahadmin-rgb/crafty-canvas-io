-- RLS attack suite. Impersonates anon / individual / business / admin users and
-- checks that every access rule holds. Runs entirely inside one transaction and
-- always ends with an exception, so nothing it does is ever committed. The
-- exception message carries the JSON results.
--
-- Run (after the hardening migration is applied):
--   psql "$DB_URL" -f supabase/tests/rls_attack_suite.sql
-- or through the Management API query endpoint.

create temp table r (n serial, label text, ok boolean, detail text) on commit drop;
grant all on r to public;
grant all on sequence r_n_seq to public;

-- expect_count(label, query, expected): query must return exactly `expected` rows
create function pg_temp.expect_count(label text, q text, expected int) returns void
language plpgsql as $$
declare c int;
begin
  execute format('select count(*) from (%s) s', q) into c;
  insert into r(label, ok, detail) values (label, c = expected, format('got %s, expected %s', c, expected));
exception when others then
  insert into r(label, ok, detail) values (label, false, 'error: ' || sqlerrm);
end $$;

-- expect_denied(label, stmt): must raise, or affect zero rows (RLS-filtered)
create function pg_temp.expect_denied(label text, stmt text) returns void
language plpgsql as $$
declare c int;
begin
  execute stmt;
  get diagnostics c = row_count;
  insert into r(label, ok, detail) values (label, c = 0, format('affected %s rows', c));
exception when others then
  insert into r(label, ok, detail) values (label, true, 'blocked: ' || left(sqlerrm, 90));
end $$;

-- expect_allowed(label, stmt): must succeed and affect at least one row
create function pg_temp.expect_allowed(label text, stmt text) returns void
language plpgsql as $$
declare c int;
begin
  execute stmt;
  get diagnostics c = row_count;
  insert into r(label, ok, detail) values (label, c > 0, format('affected %s rows', c));
exception when others then
  insert into r(label, ok, detail) values (label, false, 'error: ' || sqlerrm);
end $$;

grant execute on all functions in schema pg_temp to public;

-- ---------------------------------------------------------------- fixtures
-- A brand-new user with no profile (to test profile self-insert escalation)
insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('99999999-9999-4999-8999-999999999999', '00000000-0000-0000-0000-000000000000', 'authenticated',
        'authenticated', 'rls-test@invalid.test', '{}', '{}', now(), now());

-- An internal staff note on the demo individual's ticket
insert into public.support_ticket_messages (ticket_id, sender_user_id, body_ar, internal)
select t.id, '827d249f-a90d-4fce-92ee-003010cafe35', 'ملاحظة داخلية', true
from public.support_tickets t where t.requester_user_id = '11111111-1111-4111-8111-111111111111' limit 1;

-- Storage objects for path-based policies
insert into storage.objects (bucket_id, name, owner_id) values
  ('mahabah-documents', 'users/11111111-1111-4111-8111-111111111111/rls-test.pdf', '11111111-1111-4111-8111-111111111111'),
  ('mahabah-documents', 'organizations/44444444-4444-4444-8444-444444444444/rls-test.pdf', '22222222-2222-4222-8222-222222222222'),
  ('mahabah-documents', 'organizations/not-a-uuid/rls-test.pdf', null),
  ('mahabah-documents', 'public-submissions/x/rls-test.pdf', null);

-- ===================================================================== ANON
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select pg_temp.expect_count('anon: sees only approved assets',
  $q$ select 1 from public.real_estate_assets where status <> 'approved' $q$, 0);
select pg_temp.expect_count('anon: sees approved assets',
  $q$ select 1 from public.real_estate_assets $q$, (select 3));
select pg_temp.expect_count('anon: sees only approved contributions',
  $q$ select 1 from public.real_estate_contributions where status <> 'approved' $q$, 0);
select pg_temp.expect_denied('anon: cannot read profiles',
  $q$ select * from public.profiles $q$);
select pg_temp.expect_denied('anon: cannot read invoices',
  $q$ select * from public.invoices $q$);
select pg_temp.expect_denied('anon: cannot insert asset',
  $q$ insert into public.real_estate_assets (title_ar, slug, city_ar, asset_type_ar, usage_type_ar, area_sqm, status, metadata)
      values ('x', 'rls-anon-asset', 'الرياض', 'أرض', 'سكني', 100, 'approved', '{"source":"public"}') $q$);
select pg_temp.expect_allowed('anon: can subscribe to newsletter',
  $q$ insert into public.newsletter_subscribers (email, source) values ('rls-anon@example.com', 'footer') $q$);
select pg_temp.expect_denied('anon: newsletter rejects bad email',
  $q$ insert into public.newsletter_subscribers (email, source) values ('not-an-email', 'footer') $q$);
select pg_temp.expect_allowed('anon: can open contact ticket',
  $q$ insert into public.support_tickets (ticket_number, category, title_ar, description_ar)
      values ('RLS-ANON-1', 'contact', 'تواصل', 'رسالة تواصل') $q$);
select pg_temp.expect_denied('anon: cannot open ticket with high priority',
  $q$ insert into public.support_tickets (ticket_number, category, title_ar, description_ar, priority)
      values ('RLS-ANON-2', 'contact', 'تواصل', 'رسالة', 'urgent') $q$);
select pg_temp.expect_denied('anon: cannot post into a private ticket',
  $q$ insert into public.support_ticket_messages (ticket_id, body_ar)
      select id, 'x' from public.support_tickets where false $q$);
select pg_temp.expect_allowed('anon: can submit comment for review',
  $q$ insert into public.content_comments (content_slug, content_type, author_name, body_ar)
      values ('riyadh-market-update', 'news', 'زائر', 'تعليق تجريبي جيد') $q$);
select pg_temp.expect_denied('anon: cannot self-approve comment',
  $q$ insert into public.content_comments (content_slug, content_type, author_name, body_ar, status)
      values ('riyadh-market-update', 'news', 'زائر', 'تعليق تجريبي', 'approved') $q$);
select pg_temp.expect_denied('anon: cannot list storage objects',
  $q$ select * from storage.objects where bucket_id = 'mahabah-documents' $q$);
reset role;

-- ====================================================== NEW USER (no profile)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated"}', true);

select pg_temp.expect_denied('new user: cannot create profile as admin',
  $q$ insert into public.profiles (id, role, full_name) values (auth.uid(), 'admin', 'x') $q$);
select pg_temp.expect_denied('new user: cannot create pre-approved profile',
  $q$ insert into public.profiles (id, role, full_name, verification_status) values (auth.uid(), 'individual', 'x', 'approved') $q$);
select pg_temp.expect_denied('new user: cannot create profile for someone else',
  $q$ insert into public.profiles (id, role, full_name) values ('11111111-1111-4111-8111-111111111111', 'individual', 'x') $q$);
select pg_temp.expect_allowed('new user: can create own individual profile',
  $q$ insert into public.profiles (id, role, full_name) values (auth.uid(), 'individual', 'مستخدم') $q$);
select pg_temp.expect_denied('new user: cannot create approved organization',
  $q$ insert into public.organizations (owner_user_id, name_ar, status) values (auth.uid(), 'x', 'approved') $q$);
reset role;

-- =========================================== INDIVIDUAL (real: mahababiz1)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"1f457eef-3e95-4c88-91fd-cd8fd761342f","role":"authenticated"}', true);

select pg_temp.expect_count('individual: sees only own profile',
  $q$ select 1 from public.profiles $q$, 1);
select pg_temp.expect_denied('individual: cannot promote self to admin',
  $q$ update public.profiles set role = 'admin' where id = auth.uid() $q$);
select pg_temp.expect_denied('individual: cannot switch self to business',
  $q$ update public.profiles set role = 'business' where id = auth.uid() $q$);
select pg_temp.expect_denied('individual: cannot self-approve verification',
  $q$ update public.profiles set verification_status = 'approved' where id = auth.uid() $q$);
select pg_temp.expect_allowed('individual: can submit verification',
  $q$ update public.profiles set verification_status = 'submitted' where id = auth.uid() $q$);
select pg_temp.expect_allowed('individual: can edit own name',
  $q$ update public.profiles set full_name = full_name where id = auth.uid() $q$);
select pg_temp.expect_count('individual: no other users'' draft assets',
  $q$ select 1 from public.real_estate_assets where status <> 'approved' and owner_user_id is distinct from auth.uid() $q$, 0);
select pg_temp.expect_count('individual: sees own submitted asset',
  $q$ select 1 from public.real_estate_assets where owner_user_id = auth.uid() $q$, 1);
select pg_temp.expect_denied('individual: cannot approve own asset',
  $q$ update public.real_estate_assets set status = 'approved' where owner_user_id = auth.uid() $q$);
select pg_temp.expect_allowed('individual: can archive own asset',
  $q$ update public.real_estate_assets set status = 'archived' where owner_user_id = auth.uid() $q$);
select pg_temp.expect_count('individual: messages only from own conversations',
  $q$ select 1 from public.messages m where not exists (
        select 1 from public.conversation_participants cp where cp.conversation_id = m.conversation_id and cp.user_id = auth.uid()) $q$, 0);
select pg_temp.expect_denied('individual: cannot join someone else''s conversation',
  $q$ insert into public.conversation_participants (conversation_id, user_id)
      select id, auth.uid() from public.conversations where created_by = '11111111-1111-4111-8111-111111111111' $q$);
select pg_temp.expect_denied('individual: cannot join conversation by id',
  $q$ insert into public.conversation_participants (conversation_id, user_id)
      values ('d1000000-0000-4000-8000-000000000001', auth.uid()) $q$);
select pg_temp.expect_denied('individual: cannot post into foreign conversation',
  $q$ insert into public.messages (conversation_id, sender_user_id, body_ar)
      select c.id, auth.uid(), 'x' from (select 'd1000000-0000-4000-8000-000000000001'::uuid id) c $q$);
select pg_temp.expect_denied('individual: cannot fake a payment',
  $q$ insert into public.payments (user_id, amount_sar, method, status) values (auth.uid(), 1, 'mada', 'succeeded') $q$);
select pg_temp.expect_denied('individual: cannot create invoice',
  $q$ insert into public.invoices (invoice_number, user_id, title_ar, amount_sar, status) values ('RLS-1', auth.uid(), 'x', 1, 'paid') $q$);
select pg_temp.expect_count('individual: no other users'' invoices',
  $q$ select 1 from public.invoices where user_id is distinct from auth.uid() $q$, 0);
select pg_temp.expect_count('individual: no other users'' documents',
  $q$ select 1 from public.documents $q$, 0);
select pg_temp.expect_denied('individual: cannot read audit log',
  $q$ select 1 from public.audit_logs limit 1 $q$);
select pg_temp.expect_denied('individual: cannot read platform settings',
  $q$ select 1 from public.platform_settings limit 1 $q$);
select pg_temp.expect_denied('individual: cannot change service catalog',
  $q$ update public.services_catalog set price_sar = 0 $q$);
select pg_temp.expect_denied('individual: cannot request with preset amount',
  $q$ insert into public.service_requests (requester_user_id, service_type_ar, title_ar, description_ar, amount_sar)
      values (auth.uid(), 'تقييم', 'x', 'x', 1) $q$);
select pg_temp.expect_allowed('individual: can submit service request',
  $q$ insert into public.service_requests (requester_user_id, service_type_ar, title_ar, description_ar)
      values (auth.uid(), 'تقييم', 'طلب', 'وصف') $q$);
select pg_temp.expect_denied('individual: cannot complete own request',
  $q$ update public.service_requests set status = 'completed' where requester_user_id = auth.uid() $q$);
select pg_temp.expect_denied('individual: cannot forge notification text',
  $q$ update public.notifications set title_ar = 'x' where user_id = auth.uid() $q$);
select pg_temp.expect_count('individual: storage sees nothing of others',
  $q$ select 1 from storage.objects where bucket_id = 'mahabah-documents' and name like '%rls-test%' $q$, 0);
reset role;

-- ================================== DEMO INDIVIDUAL (ticket + internal note)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select pg_temp.expect_count('requester: cannot see internal staff notes',
  $q$ select 1 from public.support_ticket_messages where internal $q$, 0);
select pg_temp.expect_count('requester: sees public replies on own ticket',
  $q$ select 1 from public.support_ticket_messages where not internal $q$, 2);
select pg_temp.expect_denied('requester: cannot post internal note',
  $q$ insert into public.support_ticket_messages (ticket_id, sender_user_id, body_ar, internal)
      select id, auth.uid(), 'x', true from public.support_tickets where requester_user_id = auth.uid() $q$);
select pg_temp.expect_count('user: storage sees own folder only',
  $q$ select 1 from storage.objects where bucket_id = 'mahabah-documents' and name like '%rls-test%' $q$, 1);
reset role;

-- ==================================== BUSINESS (real: owns org 138ba60d)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"665e8bca-d3eb-49d7-9fc5-2df99f06124f","role":"authenticated"}', true);

select pg_temp.expect_count('business: sees only own organization',
  $q$ select 1 from public.organizations $q$, 1);
select pg_temp.expect_count('business: no other orgs'' draft assets (shadow bug)',
  $q$ select 1 from public.real_estate_assets where status <> 'approved' $q$, 0);
select pg_temp.expect_count('business: no other orgs'' draft contributions (shadow bug)',
  $q$ select 1 from public.real_estate_contributions where status <> 'approved' $q$, 0);
select pg_temp.expect_denied('business: cannot create contribution for another org (shadow bug)',
  $q$ insert into public.real_estate_contributions (organization_id, title_ar, slug, city_ar, capital_sar)
      values ('44444444-4444-4444-8444-444444444444', 'x', 'rls-foreign-contrib', 'الرياض', 1000) $q$);
select pg_temp.expect_allowed('business: can create contribution for own org',
  $q$ insert into public.real_estate_contributions (organization_id, title_ar, slug, city_ar, capital_sar)
      select id, 'مساهمة', 'rls-own-contrib', 'الرياض', 1000 from public.organizations where owner_user_id = auth.uid() $q$);
select pg_temp.expect_denied('business: cannot publish own contribution',
  $q$ update public.real_estate_contributions set status = 'approved' where slug = 'rls-own-contrib' $q$);
select pg_temp.expect_denied('business: cannot edit another org''s documents (shadow bug)',
  $q$ update public.documents set file_name = file_name where organization_id = '44444444-4444-4444-8444-444444444444' $q$);
select pg_temp.expect_denied('business: cannot delete another org''s documents (shadow bug)',
  $q$ delete from public.documents where organization_id = '44444444-4444-4444-8444-444444444444' $q$);
select pg_temp.expect_denied('business: cannot approve own organization',
  $q$ update public.organizations set verification_status = 'approved' where owner_user_id = auth.uid() $q$);
select pg_temp.expect_denied('business: cannot transfer org ownership',
  $q$ update public.organizations set owner_user_id = '22222222-2222-4222-8222-222222222222' where owner_user_id = auth.uid() $q$);
select pg_temp.expect_allowed('business: can edit own org details',
  $q$ update public.organizations set name_ar = name_ar where owner_user_id = auth.uid() $q$);
select pg_temp.expect_denied('business: cannot add self to another org',
  $q$ insert into public.organization_members (organization_id, user_id)
      values ('44444444-4444-4444-8444-444444444444', auth.uid()) $q$);
select pg_temp.expect_count('business: messages none (not a participant anywhere)',
  $q$ select 1 from public.messages $q$, 0);
reset role;

-- =========================================== BUSINESS 2 (owns org 4444…)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select pg_temp.expect_count('org owner: sees own org''s in-review asset',
  $q$ select 1 from public.real_estate_assets where status <> 'approved' $q$, 1);
select pg_temp.expect_count('org owner: sees own org documents',
  $q$ select 1 from public.documents where organization_id = '44444444-4444-4444-8444-444444444444' $q$, 2);
select pg_temp.expect_count('org owner: storage sees org folder',
  $q$ select 1 from storage.objects where bucket_id = 'mahabah-documents' and name like '%rls-test%' $q$, 1);
select pg_temp.expect_count('org owner: sees org invoices',
  $q$ select 1 from public.invoices $q$, 2);
reset role;

-- ==================================================== ADMIN (real account)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"827d249f-a90d-4fce-92ee-003010cafe35","role":"authenticated"}', true);
select pg_temp.expect_count('admin: sees all profiles',
  $q$ select 1 from public.profiles $q$, (select 7));
select pg_temp.expect_count('admin: sees all assets',
  $q$ select 1 from public.real_estate_assets $q$, 5);
select pg_temp.expect_allowed('admin: can approve verification',
  $q$ update public.profiles set verification_status = 'approved' where id = '1f457eef-3e95-4c88-91fd-cd8fd761342f' $q$);
select pg_temp.expect_allowed('admin: can approve asset',
  $q$ update public.real_estate_assets set status = 'approved' where owner_user_id = '1f457eef-3e95-4c88-91fd-cd8fd761342f' $q$);
select pg_temp.expect_allowed('admin: can read internal notes',
  $q$ select 1 from public.support_ticket_messages where internal $q$);
select pg_temp.expect_allowed('admin: can read audit log',
  $q$ select 1 from public.audit_logs $q$);
select pg_temp.expect_allowed('admin: can update invoice',
  $q$ update public.invoices set status = status $q$);
select pg_temp.expect_count('admin: storage sees all test files',
  $q$ select 1 from storage.objects where bucket_id = 'mahabah-documents' and name like '%rls-test%' $q$, 4);
reset role;

-- ======================================================= results + rollback
do $$
begin
  raise exception 'RLS_RESULTS:%', (select json_agg(json_build_object('n', n, 'ok', ok, 'label', label, 'detail', detail) order by n) from r);
end $$;
