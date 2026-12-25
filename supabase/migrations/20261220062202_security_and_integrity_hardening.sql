-- =============================================================================
-- Security and data-integrity hardening
--
-- Fixes found in the December 2026 backend audit:
--   1. Privilege escalation: any signed-in user could insert/update their own
--      profile with role = 'admin', or self-approve verification/review states.
--   2. Always-true RLS predicates: `m.organization_id = organization_id` and
--      `cp.conversation_id = conversation_id` resolved both sides to the inner
--      table, so the org-member / participant checks matched every row
--      (assets, contributions, documents, messages).
--   3. Anyone could join any conversation, read internal support notes, and
--      insert "succeeded" payments.
--   4. Inconsistent admin checks (profiles.role vs JWT app_metadata).
--   5. No foreign keys to auth.users, unindexed foreign keys, mutable
--      search_path, overly broad anon grants, duplicate permissive policies.
--
-- Design:
--   * One source of truth for authorization: public.profiles.role, read through
--     SECURITY DEFINER helpers in the unexposed `private` schema (which also
--     avoids recursive RLS evaluation and per-row subqueries).
--   * Every policy is per-command and per-role (no overlapping permissive
--     policies), uses `(select auth.uid())` for initplan caching.
--   * Columns that only staff may change are protected by triggers, because
--     RLS cannot express column-level rules. The service_role (used by the
--     Next.js server) and table owner are not restricted by these triggers.
--
-- This migration is idempotent: it drops and recreates every policy it owns.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Private schema + authorization helpers
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create or replace function private.is_org_owner(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select target_org is not null and exists (
    select 1 from public.organizations o
    where o.id = target_org and o.owner_user_id = (select auth.uid())
  );
$$;

-- Owner or listed member of the organization.
create or replace function private.is_org_member(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select target_org is not null and (
    exists (
      select 1 from public.organizations o
      where o.id = target_org and o.owner_user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.organization_members m
      where m.organization_id = target_org and m.user_id = (select auth.uid())
    )
  );
$$;

-- Storage path variants: compare as text so a malformed folder name can never
-- raise a cast error inside a policy.
create or replace function private.is_org_member_path(org_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organizations o
    where o.id::text = org_folder
      and (
        o.owner_user_id = (select auth.uid())
        or exists (
          select 1 from public.organization_members m
          where m.organization_id = o.id and m.user_id = (select auth.uid())
        )
      )
  );
$$;

create or replace function private.is_org_owner_path(org_folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organizations o
    where o.id::text = org_folder and o.owner_user_id = (select auth.uid())
  );
$$;

create or replace function private.is_conversation_creator(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = target_conversation and c.created_by = (select auth.uid())
  );
$$;

-- Creator or participant of the conversation.
create or replace function private.is_conversation_participant(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = target_conversation and c.created_by = (select auth.uid())
  )
  or exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = target_conversation and cp.user_id = (select auth.uid())
  );
$$;

-- Requester, member of the ticket's organization, or admin.
create or replace function private.can_access_ticket(target_ticket uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.support_tickets t
    where t.id = target_ticket
      and (
        t.requester_user_id = (select auth.uid())
        or private.is_org_member(t.organization_id)
        or private.is_admin()
      )
  );
$$;

-- Anonymous "contact us" tickets (no owner, category = contact).
create or replace function private.is_public_contact_ticket(target_ticket uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.support_tickets t
    where t.id = target_ticket
      and t.requester_user_id is null
      and t.organization_id is null
      and t.category = 'contact'
  );
$$;

-- Trigger: columns listed in TG_ARGV may only be changed by an admin
-- (or by the server's service_role / table owner).
create or replace function private.guard_admin_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  col text;
  new_row jsonb;
  old_row jsonb;
begin
  if current_user not in ('anon', 'authenticated') or private.is_admin() then
    return new;
  end if;

  new_row := to_jsonb(new);
  old_row := to_jsonb(old);
  foreach col in array tg_argv loop
    if new_row -> col is distinct from old_row -> col then
      raise exception 'Only an administrator can change %.%', tg_table_name, col
        using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$$;

-- Trigger: TG_ARGV[0] is a status column; TG_ARGV[1..] are the only values a
-- non-admin end user may move it to. Everything else is a staff decision.
create or replace function private.guard_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  col text := tg_argv[0];
  new_value text;
  old_value text;
begin
  if current_user not in ('anon', 'authenticated') or private.is_admin() then
    return new;
  end if;

  new_value := to_jsonb(new) ->> col;
  old_value := to_jsonb(old) ->> col;
  if new_value is distinct from old_value
     and not (new_value = any (tg_argv[1:])) then
    raise exception 'Only an administrator can set %.% to "%"', tg_table_name, col, new_value
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on all functions in schema private from public;
grant execute on function
  private.is_admin(),
  private.is_org_owner(uuid),
  private.is_org_member(uuid),
  private.is_conversation_creator(uuid),
  private.is_conversation_participant(uuid),
  private.can_access_ticket(uuid),
  private.is_public_contact_ticket(uuid),
  private.is_org_member_path(text),
  private.is_org_owner_path(text)
to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 1. Fix mutable search_path on the shared updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- updated_at triggers that were missing
drop trigger if exists content_comments_set_updated_at on public.content_comments;
create trigger content_comments_set_updated_at before update on public.content_comments
  for each row execute function public.set_updated_at();
drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at before update on public.platform_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Referential integrity to auth.users
--    personal data -> cascade, authorship/financial history -> set null,
--    organization owner -> restrict (transfer or delete the org first).
-- -----------------------------------------------------------------------------
do $$
declare
  fk record;
begin
  for fk in
    select * from (values
      ('profiles',                  'id',                'cascade'),
      ('asset_interests',           'user_id',           'cascade'),
      ('contribution_interests',    'user_id',           'cascade'),
      ('conversation_participants', 'user_id',           'cascade'),
      ('organization_members',      'user_id',           'cascade'),
      ('saved_content',             'user_id',           'cascade'),
      ('notifications',             'user_id',           'cascade'),
      ('real_estate_assets',        'owner_user_id',     'cascade'),
      ('service_requests',          'requester_user_id', 'cascade'),
      ('verification_requests',     'requester_user_id', 'cascade'),
      ('support_tickets',           'requester_user_id', 'cascade'),
      ('documents',                 'owner_user_id',     'cascade'),
      ('subscriptions',             'user_id',           'cascade'),
      ('invoices',                  'user_id',           'set null'),
      ('payments',                  'user_id',           'set null'),
      ('audit_logs',                'actor_user_id',     'set null'),
      ('conversations',             'created_by',        'set null'),
      ('documents',                 'uploaded_by',       'set null'),
      ('messages',                  'sender_user_id',    'set null'),
      ('support_ticket_messages',   'sender_user_id',    'set null'),
      ('platform_settings',         'updated_by',        'set null'),
      ('verification_requests',     'reviewed_by',       'set null'),
      ('organizations',             'owner_user_id',     'restrict')
    ) as t(tbl, col, on_delete)
  loop
    execute format(
      'alter table public.%I drop constraint if exists %I',
      fk.tbl, fk.tbl || '_' || fk.col || '_auth_users_fkey'
    );
    -- On a fresh database the demo audit rows are inserted before their users
    -- exist. Clear such dangling references so the constraint can be added.
    if fk.on_delete = 'set null' then
      execute format(
        'update public.%I set %I = null where %I is not null and %I not in (select id from auth.users)',
        fk.tbl, fk.col, fk.col, fk.col
      );
    end if;
    execute format(
      'alter table public.%I add constraint %I foreign key (%I) references auth.users(id) on delete %s',
      fk.tbl, fk.tbl || '_' || fk.col || '_auth_users_fkey', fk.col, fk.on_delete
    );
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Indexes for foreign keys (unindexed FKs + the new auth.users FKs)
-- -----------------------------------------------------------------------------
create index if not exists audit_logs_organization_idx on public.audit_logs (organization_id);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_user_id);
create index if not exists conversations_organization_idx on public.conversations (organization_id);
create index if not exists conversations_created_by_idx on public.conversations (created_by);
create index if not exists conversation_participants_user_idx on public.conversation_participants (user_id);
create index if not exists documents_organization_idx on public.documents (organization_id);
create index if not exists documents_uploaded_by_idx on public.documents (uploaded_by);
create index if not exists invoices_subscription_idx on public.invoices (subscription_id);
create index if not exists messages_conversation_created_idx on public.messages (conversation_id, created_at);
create index if not exists messages_sender_idx on public.messages (sender_user_id);
create index if not exists payments_invoice_idx on public.payments (invoice_id);
create index if not exists payments_organization_idx on public.payments (organization_id);
create index if not exists payments_user_idx on public.payments (user_id);
create index if not exists contributions_asset_idx on public.real_estate_contributions (asset_id);
create index if not exists service_requests_asset_idx on public.service_requests (asset_id);
create index if not exists service_requests_contribution_idx on public.service_requests (contribution_id);
create index if not exists subscriptions_organization_idx on public.subscriptions (organization_id);
create index if not exists subscriptions_user_idx on public.subscriptions (user_id);
create index if not exists support_ticket_messages_ticket_created_idx on public.support_ticket_messages (ticket_id, created_at);
create index if not exists support_ticket_messages_sender_idx on public.support_ticket_messages (sender_user_id);
create index if not exists support_tickets_organization_idx on public.support_tickets (organization_id);
create index if not exists verification_requests_organization_idx on public.verification_requests (organization_id);
create index if not exists verification_requests_requester_idx on public.verification_requests (requester_user_id);
create index if not exists verification_requests_reviewed_by_idx on public.verification_requests (reviewed_by);
create index if not exists organization_members_user_idx on public.organization_members (user_id);
create index if not exists asset_interests_user_idx on public.asset_interests (user_id);
create index if not exists contribution_interests_user_idx on public.contribution_interests (user_id);
create index if not exists platform_settings_updated_by_idx on public.platform_settings (updated_by);

-- -----------------------------------------------------------------------------
-- 4. Grants: least privilege for anon; authenticated is governed by RLS.
--    TRUNCATE / REFERENCES / TRIGGER are never needed by API roles.
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;

grant usage on schema public to anon, authenticated;

grant select on
  public.real_estate_assets,
  public.real_estate_contributions,
  public.services_catalog,
  public.service_providers,
  public.content_items,
  public.content_comments
to anon;
grant insert on
  public.newsletter_subscribers,
  public.content_comments,
  public.support_tickets,
  public.support_ticket_messages
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;

-- The financial RPC stays server-only.
revoke all on function public.pay_dashboard_invoice(uuid, text, uuid, uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.pay_dashboard_invoice(uuid, text, uuid, uuid, text, uuid, text) to service_role;
revoke all on function public.set_updated_at() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. Drop every existing policy on public tables, then rebuild cleanly
-- -----------------------------------------------------------------------------
do $$
declare
  pol record;
begin
  for pol in
    select tablename, policyname from pg_policies where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

-- Make sure RLS is on for every table in the exposed schema.
do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      id = (select auth.uid())
      and role in ('individual', 'business')
      and verification_status = 'draft'
    )
  );
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));
create policy profiles_delete on public.profiles for delete to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------- organizations
create policy organizations_select on public.organizations for select to authenticated
  using (private.is_org_member(id) or (select private.is_admin()));
create policy organizations_insert on public.organizations for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      owner_user_id = (select auth.uid())
      and status in ('draft', 'submitted')
      and verification_status in ('draft', 'submitted')
    )
  );
create policy organizations_update on public.organizations for update to authenticated
  using (owner_user_id = (select auth.uid()) or (select private.is_admin()))
  with check (owner_user_id = (select auth.uid()) or (select private.is_admin()));
create policy organizations_delete on public.organizations for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------- organization_members
create policy organization_members_select on public.organization_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );
create policy organization_members_insert on public.organization_members for insert to authenticated
  with check (private.is_org_owner(organization_id) or (select private.is_admin()));
create policy organization_members_update on public.organization_members for update to authenticated
  using (private.is_org_owner(organization_id) or (select private.is_admin()))
  with check (private.is_org_owner(organization_id) or (select private.is_admin()));
create policy organization_members_delete on public.organization_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );

-- ------------------------------------------------------ real_estate_assets
create policy assets_select_public on public.real_estate_assets for select to anon
  using (status = 'approved');
create policy assets_select on public.real_estate_assets for select to authenticated
  using (
    status = 'approved'
    or owner_user_id = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy assets_insert on public.real_estate_assets for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      (owner_user_id = (select auth.uid()) or private.is_org_member(organization_id))
      and status in ('draft', 'submitted')
    )
  );
create policy assets_update on public.real_estate_assets for update to authenticated
  using (
    owner_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  )
  with check (
    owner_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );
create policy assets_delete on public.real_estate_assets for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------- asset_interests
create policy asset_interests_select on public.asset_interests for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy asset_interests_insert on public.asset_interests for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy asset_interests_delete on public.asset_interests for delete to authenticated
  using (user_id = (select auth.uid()));

-- ----------------------------------------------- real_estate_contributions
create policy contributions_select_public on public.real_estate_contributions for select to anon
  using (status = 'approved');
create policy contributions_select on public.real_estate_contributions for select to authenticated
  using (
    status = 'approved'
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy contributions_insert on public.real_estate_contributions for insert to authenticated
  with check (
    (select private.is_admin())
    or (private.is_org_member(organization_id) and status in ('draft', 'submitted'))
  );
create policy contributions_update on public.real_estate_contributions for update to authenticated
  using (private.is_org_owner(organization_id) or (select private.is_admin()))
  with check (private.is_org_owner(organization_id) or (select private.is_admin()));
create policy contributions_delete on public.real_estate_contributions for delete to authenticated
  using ((select private.is_admin()));

-- --------------------------------------------------- contribution_interests
create policy contribution_interests_select on public.contribution_interests for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy contribution_interests_insert on public.contribution_interests for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy contribution_interests_delete on public.contribution_interests for delete to authenticated
  using (user_id = (select auth.uid()));

-- --------------------------------------------------------- services_catalog
create policy services_catalog_select_public on public.services_catalog for select to anon
  using (active);
create policy services_catalog_select on public.services_catalog for select to authenticated
  using (active or (select private.is_admin()));
create policy services_catalog_insert on public.services_catalog for insert to authenticated
  with check ((select private.is_admin()));
create policy services_catalog_update on public.services_catalog for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy services_catalog_delete on public.services_catalog for delete to authenticated
  using ((select private.is_admin()));

-- --------------------------------------------------------- service_requests
create policy service_requests_select on public.service_requests for select to authenticated
  using (
    requester_user_id = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy service_requests_insert on public.service_requests for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      (requester_user_id = (select auth.uid()) or private.is_org_member(organization_id))
      and status in ('draft', 'submitted')
      and amount_sar is null
    )
  );
create policy service_requests_update on public.service_requests for update to authenticated
  using (
    requester_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  )
  with check (
    requester_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );
create policy service_requests_delete on public.service_requests for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------- verification_requests
create policy verification_requests_select on public.verification_requests for select to authenticated
  using (
    requester_user_id = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy verification_requests_insert on public.verification_requests for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      (requester_user_id = (select auth.uid()) or private.is_org_owner(organization_id))
      and status in ('draft', 'submitted')
      and reviewed_by is null
      and reviewed_at is null
    )
  );
create policy verification_requests_update on public.verification_requests for update to authenticated
  using (
    requester_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  )
  with check (
    requester_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );
create policy verification_requests_delete on public.verification_requests for delete to authenticated
  using ((select private.is_admin()));

-- ------------------------------------------- subscriptions/invoices/payments
-- Read by the owner (or org owner); written only by admins / the server.
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or private.is_org_owner(organization_id) or (select private.is_admin()));
create policy subscriptions_insert on public.subscriptions for insert to authenticated
  with check ((select private.is_admin()));
create policy subscriptions_update on public.subscriptions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy subscriptions_delete on public.subscriptions for delete to authenticated
  using ((select private.is_admin()));

create policy invoices_select on public.invoices for select to authenticated
  using (user_id = (select auth.uid()) or private.is_org_owner(organization_id) or (select private.is_admin()));
create policy invoices_insert on public.invoices for insert to authenticated
  with check ((select private.is_admin()));
create policy invoices_update on public.invoices for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy invoices_delete on public.invoices for delete to authenticated
  using ((select private.is_admin()));

create policy payments_select on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or private.is_org_owner(organization_id) or (select private.is_admin()));
create policy payments_insert on public.payments for insert to authenticated
  with check ((select private.is_admin()));
create policy payments_update on public.payments for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy payments_delete on public.payments for delete to authenticated
  using ((select private.is_admin()));

-- ------------------------------------------------------------ notifications
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or private.is_org_owner(organization_id) or (select private.is_admin()));
create policy notifications_insert on public.notifications for insert to authenticated
  with check ((select private.is_admin()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid()) or private.is_org_owner(organization_id) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or private.is_org_owner(organization_id) or (select private.is_admin()));
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- ------------------------------------------------------------ conversations
create policy conversations_select on public.conversations for select to authenticated
  using (private.is_conversation_participant(id) or (select private.is_admin()));
create policy conversations_insert on public.conversations for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy conversations_update on public.conversations for update to authenticated
  using (private.is_conversation_participant(id) or (select private.is_admin()))
  with check (private.is_conversation_participant(id) or (select private.is_admin()));
create policy conversations_delete on public.conversations for delete to authenticated
  using ((select private.is_admin()));

create policy conversation_participants_select on public.conversation_participants for select to authenticated
  using (private.is_conversation_participant(conversation_id) or (select private.is_admin()));
-- Only the conversation's creator (or an admin) can add people. Previously any
-- user could add themselves to any conversation and read it.
create policy conversation_participants_insert on public.conversation_participants for insert to authenticated
  with check (private.is_conversation_creator(conversation_id) or (select private.is_admin()));
create policy conversation_participants_delete on public.conversation_participants for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_conversation_creator(conversation_id)
    or (select private.is_admin())
  );

create policy messages_select on public.messages for select to authenticated
  using (private.is_conversation_participant(conversation_id) or (select private.is_admin()));
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_user_id = (select auth.uid())
    and (private.is_conversation_participant(conversation_id) or (select private.is_admin()))
  );
create policy messages_update on public.messages for update to authenticated
  using (private.is_conversation_participant(conversation_id) or (select private.is_admin()))
  with check (private.is_conversation_participant(conversation_id) or (select private.is_admin()));
create policy messages_delete on public.messages for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------- support_tickets
create policy support_tickets_select on public.support_tickets for select to authenticated
  using (
    requester_user_id = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy support_tickets_insert_public on public.support_tickets for insert to anon
  with check (
    requester_user_id is null
    and organization_id is null
    and category = 'contact'
    and status = 'submitted'
    and priority = 'normal'
  );
create policy support_tickets_insert on public.support_tickets for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      status = 'submitted'
      and priority = 'normal'
      and (
        requester_user_id = (select auth.uid())
        or private.is_org_member(organization_id)
        or (requester_user_id is null and organization_id is null and category = 'contact')
      )
    )
  );
create policy support_tickets_update on public.support_tickets for update to authenticated
  using (
    requester_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  )
  with check (
    requester_user_id = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );
create policy support_tickets_delete on public.support_tickets for delete to authenticated
  using ((select private.is_admin()));

-- Internal staff notes are hidden from requesters.
create policy support_ticket_messages_select on public.support_ticket_messages for select to authenticated
  using (
    (select private.is_admin())
    or (internal = false and private.can_access_ticket(ticket_id))
  );
create policy support_ticket_messages_insert_public on public.support_ticket_messages for insert to anon
  with check (
    sender_user_id is null
    and internal = false
    and private.is_public_contact_ticket(ticket_id)
  );
create policy support_ticket_messages_insert on public.support_ticket_messages for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      internal = false
      and (
        (sender_user_id = (select auth.uid()) and private.can_access_ticket(ticket_id))
        or (sender_user_id is null and private.is_public_contact_ticket(ticket_id))
      )
    )
  );
create policy support_ticket_messages_delete on public.support_ticket_messages for delete to authenticated
  using ((select private.is_admin()));

-- --------------------------------------------------- newsletter_subscribers
create policy newsletter_subscribers_insert_public on public.newsletter_subscribers for insert to anon
  with check (
    email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    and char_length(email) <= 320
    and source in ('website', 'content_detail_page', 'contact_page', 'footer')
    and confirmed_at is null
  );
create policy newsletter_subscribers_insert on public.newsletter_subscribers for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
      and char_length(email) <= 320
      and source in ('website', 'content_detail_page', 'contact_page', 'footer')
      and confirmed_at is null
    )
  );
create policy newsletter_subscribers_select on public.newsletter_subscribers for select to authenticated
  using ((select private.is_admin()));
create policy newsletter_subscribers_update on public.newsletter_subscribers for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy newsletter_subscribers_delete on public.newsletter_subscribers for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------- documents
create policy documents_select on public.documents for select to authenticated
  using (
    owner_user_id = (select auth.uid())
    or uploaded_by = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy documents_insert on public.documents for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      uploaded_by = (select auth.uid())
      and (owner_user_id = (select auth.uid()) or private.is_org_member(organization_id))
    )
  );
create policy documents_update on public.documents for update to authenticated
  using (
    owner_user_id = (select auth.uid())
    or uploaded_by = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  )
  with check (
    owner_user_id = (select auth.uid())
    or uploaded_by = (select auth.uid())
    or private.is_org_member(organization_id)
    or (select private.is_admin())
  );
create policy documents_delete on public.documents for delete to authenticated
  using (
    owner_user_id = (select auth.uid())
    or uploaded_by = (select auth.uid())
    or private.is_org_owner(organization_id)
    or (select private.is_admin())
  );

-- ------------------------------------------------ admin-only tables
create policy platform_settings_select on public.platform_settings for select to authenticated
  using ((select private.is_admin()));
create policy platform_settings_insert on public.platform_settings for insert to authenticated
  with check ((select private.is_admin()));
create policy platform_settings_update on public.platform_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy platform_settings_delete on public.platform_settings for delete to authenticated
  using ((select private.is_admin()));

create policy audit_logs_select on public.audit_logs for select to authenticated
  using ((select private.is_admin()));
create policy audit_logs_insert on public.audit_logs for insert to authenticated
  with check ((select private.is_admin()));

create policy admin_roles_select on public.admin_roles for select to authenticated
  using ((select private.is_admin()));
create policy admin_roles_insert on public.admin_roles for insert to authenticated
  with check ((select private.is_admin()));
create policy admin_roles_update on public.admin_roles for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_roles_delete on public.admin_roles for delete to authenticated
  using ((select private.is_admin()));

-- ------------------------------------------------------- service_providers
create policy service_providers_select_public on public.service_providers for select to anon
  using (status = 'approved');
create policy service_providers_select on public.service_providers for select to authenticated
  using (status = 'approved' or (select private.is_admin()));
create policy service_providers_insert on public.service_providers for insert to authenticated
  with check ((select private.is_admin()));
create policy service_providers_update on public.service_providers for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy service_providers_delete on public.service_providers for delete to authenticated
  using ((select private.is_admin()));

-- ------------------------------------------------------------ content_items
create policy content_items_select_public on public.content_items for select to anon
  using (status = 'published');
create policy content_items_select on public.content_items for select to authenticated
  using (status = 'published' or (select private.is_admin()));
create policy content_items_insert on public.content_items for insert to authenticated
  with check ((select private.is_admin()));
create policy content_items_update on public.content_items for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy content_items_delete on public.content_items for delete to authenticated
  using ((select private.is_admin()));

-- --------------------------------------------------------- content_comments
create policy content_comments_select_public on public.content_comments for select to anon
  using (status = 'approved');
create policy content_comments_select on public.content_comments for select to authenticated
  using (status = 'approved' or (select private.is_admin()));
create policy content_comments_insert_public on public.content_comments for insert to anon
  with check (
    status = 'submitted'
    and length(trim(author_name)) between 2 and 120
    and length(trim(body_ar)) between 5 and 2000
  );
create policy content_comments_insert on public.content_comments for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      status = 'submitted'
      and length(trim(author_name)) between 2 and 120
      and length(trim(body_ar)) between 5 and 2000
    )
  );
create policy content_comments_update on public.content_comments for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy content_comments_delete on public.content_comments for delete to authenticated
  using ((select private.is_admin()));

-- ------------------------------------------------------------ saved_content
create policy saved_content_select on public.saved_content for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy saved_content_insert on public.saved_content for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy saved_content_update on public.saved_content for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy saved_content_delete on public.saved_content for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 6. Column guards (staff-only columns and review states)
-- -----------------------------------------------------------------------------
drop trigger if exists profiles_guard_admin_columns on public.profiles;
create trigger profiles_guard_admin_columns before update on public.profiles
  for each row execute function private.guard_admin_columns('id', 'role');
drop trigger if exists profiles_guard_verification on public.profiles;
create trigger profiles_guard_verification before update on public.profiles
  for each row execute function private.guard_status_transition('verification_status', 'draft', 'submitted');

drop trigger if exists organizations_guard_admin_columns on public.organizations;
create trigger organizations_guard_admin_columns before update on public.organizations
  for each row execute function private.guard_admin_columns('owner_user_id');
drop trigger if exists organizations_guard_status on public.organizations;
create trigger organizations_guard_status before update on public.organizations
  for each row execute function private.guard_status_transition('status', 'draft', 'submitted');
drop trigger if exists organizations_guard_verification on public.organizations;
create trigger organizations_guard_verification before update on public.organizations
  for each row execute function private.guard_status_transition('verification_status', 'draft', 'submitted');

drop trigger if exists assets_guard_admin_columns on public.real_estate_assets;
create trigger assets_guard_admin_columns before update on public.real_estate_assets
  for each row execute function private.guard_admin_columns('owner_user_id');
drop trigger if exists assets_guard_status on public.real_estate_assets;
create trigger assets_guard_status before update on public.real_estate_assets
  for each row execute function private.guard_status_transition('status', 'draft', 'submitted', 'archived');

drop trigger if exists contributions_guard_status on public.real_estate_contributions;
create trigger contributions_guard_status before update on public.real_estate_contributions
  for each row execute function private.guard_status_transition('status', 'draft', 'submitted', 'archived');

drop trigger if exists service_requests_guard_admin_columns on public.service_requests;
create trigger service_requests_guard_admin_columns before update on public.service_requests
  for each row execute function private.guard_admin_columns('requester_user_id', 'amount_sar', 'priority', 'due_date');
drop trigger if exists service_requests_guard_status on public.service_requests;
create trigger service_requests_guard_status before update on public.service_requests
  for each row execute function private.guard_status_transition('status', 'draft', 'submitted', 'cancelled');

drop trigger if exists verification_requests_guard_admin_columns on public.verification_requests;
create trigger verification_requests_guard_admin_columns before update on public.verification_requests
  for each row execute function private.guard_admin_columns('requester_user_id', 'organization_id', 'reviewed_by', 'reviewed_at', 'notes');
drop trigger if exists verification_requests_guard_status on public.verification_requests;
create trigger verification_requests_guard_status before update on public.verification_requests
  for each row execute function private.guard_status_transition('status', 'draft', 'submitted');

drop trigger if exists support_tickets_guard_admin_columns on public.support_tickets;
create trigger support_tickets_guard_admin_columns before update on public.support_tickets
  for each row execute function private.guard_admin_columns('ticket_number', 'requester_user_id', 'organization_id', 'priority');
drop trigger if exists support_tickets_guard_status on public.support_tickets;
create trigger support_tickets_guard_status before update on public.support_tickets
  for each row execute function private.guard_status_transition('status', 'submitted', 'completed', 'cancelled');

drop trigger if exists notifications_guard_admin_columns on public.notifications;
create trigger notifications_guard_admin_columns before update on public.notifications
  for each row execute function private.guard_admin_columns(
    'user_id', 'organization_id', 'title_ar', 'body_ar', 'category', 'action_url', 'metadata', 'created_at'
  );

drop trigger if exists conversations_guard_admin_columns on public.conversations;
create trigger conversations_guard_admin_columns before update on public.conversations
  for each row execute function private.guard_admin_columns('created_by', 'organization_id');

drop trigger if exists messages_guard_admin_columns on public.messages;
create trigger messages_guard_admin_columns before update on public.messages
  for each row execute function private.guard_admin_columns('conversation_id', 'sender_user_id', 'body_ar', 'metadata', 'created_at');

drop trigger if exists documents_guard_admin_columns on public.documents;
create trigger documents_guard_admin_columns before update on public.documents
  for each row execute function private.guard_admin_columns('owner_user_id', 'organization_id', 'bucket', 'storage_path', 'uploaded_by');

-- -----------------------------------------------------------------------------
-- 7. Storage: documents bucket (private). Paths:
--      users/<uid>/...            -> that user
--      organizations/<org_id>/... -> org owner or members
--      public-submissions/...     -> server (service_role) only
-- -----------------------------------------------------------------------------
drop policy if exists "mahabah_documents_storage_select" on storage.objects;
drop policy if exists "mahabah_documents_storage_insert" on storage.objects;
drop policy if exists "mahabah_documents_storage_update" on storage.objects;
drop policy if exists "mahabah_documents_storage_delete" on storage.objects;

create policy "mahabah_documents_storage_select" on storage.objects for select to authenticated
  using (
    bucket_id = 'mahabah-documents'
    and (
      ((storage.foldername(name))[1] = 'users' and (storage.foldername(name))[2] = (select auth.uid())::text)
      or (
        (storage.foldername(name))[1] = 'organizations'
        and private.is_org_member_path((storage.foldername(name))[2])
      )
      or (select private.is_admin())
    )
  );
create policy "mahabah_documents_storage_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'mahabah-documents'
    and (
      ((storage.foldername(name))[1] = 'users' and (storage.foldername(name))[2] = (select auth.uid())::text)
      or (
        (storage.foldername(name))[1] = 'organizations'
        and private.is_org_member_path((storage.foldername(name))[2])
      )
      or (select private.is_admin())
    )
  );
create policy "mahabah_documents_storage_update" on storage.objects for update to authenticated
  using (
    bucket_id = 'mahabah-documents'
    and (
      ((storage.foldername(name))[1] = 'users' and (storage.foldername(name))[2] = (select auth.uid())::text)
      or (
        (storage.foldername(name))[1] = 'organizations'
        and private.is_org_member_path((storage.foldername(name))[2])
      )
      or (select private.is_admin())
    )
  )
  with check (
    bucket_id = 'mahabah-documents'
    and (
      ((storage.foldername(name))[1] = 'users' and (storage.foldername(name))[2] = (select auth.uid())::text)
      or (
        (storage.foldername(name))[1] = 'organizations'
        and private.is_org_member_path((storage.foldername(name))[2])
      )
      or (select private.is_admin())
    )
  );
create policy "mahabah_documents_storage_delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'mahabah-documents'
    and (
      ((storage.foldername(name))[1] = 'users' and (storage.foldername(name))[2] = (select auth.uid())::text)
      or (
        (storage.foldername(name))[1] = 'organizations'
        and private.is_org_owner_path((storage.foldername(name))[2])
      )
      or (select private.is_admin())
    )
  );
