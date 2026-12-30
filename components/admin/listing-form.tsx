"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ImagePlus, Loader2, X } from "lucide-react";
import { isOfferingUrl } from "@/lib/api/offering-url";
import type { AdminListing, AdminListingKind } from "@/lib/supabase/admin-listings";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGES = 8;

const assetTypes = ["أرض خام", "أرض سكنية", "أرض تجارية", "أرض صناعية", "أرض زراعية", "أصل قائم", "عمارة", "مجمع تجاري", "مشروع متعثر"];
const usageTypes = ["سكني", "تجاري", "صناعي", "زراعي", "استثماري", "متعدد الاستخدام"];
const stages = ["تحت الدراسة", "قيد الهيكلة", "تحت الطرح", "مفتوحة", "مغلقة", "تخارج"];
const statusLabels: Record<string, string> = {
  approved: "منشور في الموقع",
  draft: "مسودة (لا تظهر للزوار)",
  archived: "مؤرشف (مخفي)",
  submitted: "بانتظار المراجعة",
  in_review: "قيد المراجعة",
  needs_changes: "بحاجة لتعديل",
  rejected: "مرفوض",
};

const control = "min-h-12 min-w-0 w-full rounded-xl border border-[#dcd5cd] bg-white px-4 text-base md:text-sm font-medium text-[#231e19] outline-none transition focus:border-[#896041] focus:ring-2 focus:ring-[#896041]/15";
const card = "rounded-2xl border border-[#E6DED5] bg-white p-5 sm:p-6";

type Picture = { url: string } | { file: File };
const wholeFields = new Set(["frontageCount", "durationMonths", "fundedPercent", "investorsCount", "remainingDays", "unitsCount"]);
const maxLengths: Record<string, number> = {
  title: 180, city: 80, district: 80, usageType: 80, deedNumber: 60, offeringUrl: 500,
  licenseNumber: 80, licensedEntityName: 160, authorizedPlatform: 160,
};

function Thumbnail({ picture, index }: { picture: Picture; index: number }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!("file" in picture)) return;
    const url = URL.createObjectURL(picture.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);
  const src = "url" in picture ? picture.url : preview;
  // eslint-disable-next-line @next/next/no-img-element -- local previews are not optimisable
  return src ? <img src={src} alt={"صورة " + (index + 1)} className="aspect-square w-full rounded-xl border border-[#EDE6DE] object-cover" /> : null;
}

function Field({ label, name, value, required, type = "text", placeholder }: { label: string; name: string; value?: string | number; required?: boolean; type?: "text" | "number" | "url"; placeholder?: string }) {
  const whole = wholeFields.has(name);
  const percent = name === "fundedPercent" || name === "expectedReturn";
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-extrabold text-[#3B332C]">
      <span>{label}{required ? <span className="text-[#B42318]"> *</span> : null}</span>
      <input name={name} type={type} defaultValue={value ?? ""} required={required} placeholder={placeholder} min={type === "number" ? required ? whole ? 1 : 0.01 : 0 : undefined}
        max={percent ? 100 : whole ? 2147483647 : undefined}
        minLength={name === "title" ? 3 : name === "city" ? 2 : undefined}
        maxLength={maxLengths[name]} step={type === "number" ? whole ? 1 : "any" : undefined} dir={type === "url" ? "ltr" : undefined} className={control} />
    </label>
  );
}

function Choice({ label, name, value, options }: { label: string; name: string; value?: string; options: string[] }) {
  // A value saved by a user that is not in the list must survive editing.
  const all = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <label className="grid gap-1.5 text-sm font-extrabold text-[#3B332C]">
      <span>{label}<span className="text-[#B42318]"> *</span></span>
      <select name={name} defaultValue={value ?? all[0]} required className={control}>
        {all.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

export function ListingForm({ kind, listing, listHref }: { kind: AdminListingKind; listing: AdminListing | null; listHref: string }) {
  const router = useRouter();
  const [id, setId] = useState(listing?.id);
  const [pictures, setPictures] = useState<Picture[]>(() => (listing?.images ?? []).map((url) => ({ url })));
  const [status, setStatus] = useState(listing?.status ?? "draft");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ slug: string; status: string } | null>(null);
  const isAsset = kind === "asset";
  const maxImages = isAsset ? MAX_IMAGES : 1;
  const statuses = ["approved", "draft", "archived"];
  if (listing && !statuses.includes(listing.status)) statuses.unshift(listing.status);

  function addPictures(files: FileList | null) {
    const chosen = Array.from(files ?? []);
    if (chosen.some(file => !file.size || !["image/jpeg","image/webp","image/png"].includes(file.type))) {
      return setError("اختر صوراً بصيغة JPG أو PNG أو WebP.");
    }
    if (isAsset && chosen.length + pictures.length > maxImages) {
      return setError("الحد الأقصى 8 صور. احذف صورة أو اختر عدداً أقل.");
    }
    const tooBig = chosen.find((file) => file.size > MAX_IMAGE_BYTES);
    if (tooBig) return setError(`الصورة «${tooBig.name}» أكبر من 8MB`);
    setError("");
    const added = chosen.map((file) => ({ file }));
    if (!added.length) return;
    setPictures((current) => isAsset ? [...current, ...added] : added.slice(0, 1));
  }

  async function send(payload: Record<string, unknown>) {
    const response = await fetch("/api/dashboard/listing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.id) throw new Error(data?.error ?? "تعذر الحفظ، حاول مرة أخرى");
    return data as { id: string; slug: string };
  }

  async function upload(file: File, entityId: string) {
    const form = new FormData();
    form.set("file", file);
    form.set("scope", "admin");
    form.set("entityType", "listing_image");
    form.set("entityId", entityId);
    const response = await fetch("/api/dashboard/document", { method: "POST", body: form });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.id) throw new Error(data?.error ?? `تعذر رفع الصورة «${file.name}»`);
    return `/api/media/${data.id as string}`;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    const hasNewFiles = pictures.some((picture) => "file" in picture);
    setError("");
    setSaved(null);
    if (values.offeringUrl?.trim() && !isOfferingUrl(values.offeringUrl.trim())) {
      return setError("أدخل رابط طرح صالحاً يبدأ بـ https://");
    }
    // Checked here too, so pictures are not uploaded for a save that would fail.
    if (!isAsset && values.status === "approved" && !values.licenseNumber?.trim()) {
      return setError("أدخل رقم الترخيص قبل نشر المساهمة، أو احفظها كمسودة");
    }
    try {
      let currentId = id;
      // Pictures belong to a saved record, so a new one is first kept as a draft.
      if (!currentId && hasNewFiles) {
        setBusy("جار الحفظ...");
        currentId = (await send({ ...values, kind, status: "draft", images: [] })).id;
        setId(currentId);
      }

      const images: string[] = [];
      const next = [...pictures];
      for (const [index, picture] of next.entries()) {
        if ("url" in picture) {
          images.push(picture.url);
          continue;
        }
        setBusy("جار رفع الصور...");
        const url = await upload(picture.file, currentId as string);
        images.push(url);
        // Remember it, so a retry does not upload the same file twice.
        next[index] = { url };
        setPictures([...next]);
      }

      setBusy("جار الحفظ...");
      const result = await send({ ...values, kind, id: currentId, images });
      setId(result.id);
      setSaved({ slug: result.slug, status: values.status });
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "تعذر الحفظ، حاول مرة أخرى");
    } finally {
      setBusy("");
    }
  }

  const publicHref = `/${isAsset ? "assets" : "contributions"}/${encodeURIComponent(saved?.slug ?? "")}`;

  return (
    <form onSubmit={submit} onChange={() => setSaved(null)} aria-busy={Boolean(busy)}>
      <fieldset disabled={Boolean(busy)} className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
      <div className="grid gap-5">
        <section className={card}>
          <h2 className="text-lg font-extrabold text-[#231e19]">البيانات الأساسية</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field name="title" label={isAsset ? "اسم الأصل" : "اسم المساهمة"} value={listing?.title} required />
            {isAsset
              ? <Choice name="assetType" label="نوع الأصل" value={listing?.assetType} options={assetTypes} />
              : <Choice name="stage" label="المرحلة" value={listing?.stage} options={stages} />}
            <Field name="city" label="المدينة" value={listing?.city} required />
            <Field name="district" label="الحي" value={listing?.district} />
            <label className="grid gap-1.5 text-sm font-extrabold text-[#3B332C] md:col-span-2">
              <span>الوصف<span className="text-[#B42318]"> *</span></span>
              <textarea name="description" required minLength={3} maxLength={4000} defaultValue={listing?.description ?? ""} className={`${control} h-32 py-2.5 leading-7`} />
            </label>
          </div>
        </section>

        {isAsset ? (
          <section className={card}>
            <h2 className="text-lg font-extrabold text-[#231e19]">تفاصيل الأصل</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field name="areaSqm" label="المساحة (م²)" type="number" value={listing?.areaSqm} required />
              <Choice name="usageType" label="نوع الاستخدام" value={listing?.usageType} options={usageTypes} />
              <Field name="estimatedValue" label="القيمة التقديرية (ر.س)" type="number" value={listing?.estimatedValue} />
              <Field name="streetWidth" label="عرض الشارع (م)" type="number" value={listing?.streetWidth} />
              <Field name="frontageCount" label="عدد الواجهات" type="number" value={listing?.frontageCount} />
              <Field name="deedNumber" label="رقم الصك" value={listing?.deedNumber} />
            </div>
          </section>
        ) : (
          <>
            <section className={card}>
              <h2 className="text-lg font-extrabold text-[#231e19]">الأرقام</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field name="capitalSar" label="رأس المال (ر.س)" type="number" value={listing?.capitalSar} required />
                <Field name="durationMonths" label="المدة (شهر)" type="number" value={listing?.durationMonths} required />
                <Field name="fundedPercent" label="نسبة التغطية %" type="number" value={listing?.fundedPercent} />
                <Field name="investorsCount" label="عدد المستثمرين" type="number" value={listing?.investorsCount} />
                <Field name="expectedReturn" label="العائد المتوقع %" type="number" value={listing?.expectedReturn} />
                <Field name="remainingDays" label="الأيام المتبقية" type="number" value={listing?.remainingDays} />
                <Field name="areaSqm" label="المساحة (م²)" type="number" value={listing?.areaSqm} />
                <Field name="unitsCount" label="عدد الوحدات" type="number" value={listing?.unitsCount} />
                <Field name="usageType" label="نوع الاستخدام" value={listing?.usageType} />
              </div>
            </section>
            <section className={card}>
              <h2 className="text-lg font-extrabold text-[#231e19]">الترخيص والطرح</h2>
              <p className="mt-1 text-xs font-bold text-[#8A7D70]">رقم الترخيص مطلوب لنشر المساهمة.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field name="licenseNumber" label="رقم الترخيص" required={status === "approved"} value={listing?.licenseNumber} />
                <Field name="licensedEntityName" label="الجهة الطارحة المرخصة" value={listing?.licensedEntityName} />
                <Field name="authorizedPlatform" label="المنصة المعتمدة" value={listing?.authorizedPlatform} />
                <Field name="offeringUrl" label="رابط الطرح" type="url" value={listing?.offeringUrl} placeholder="https://" />
              </div>
            </section>
          </>
        )}
      </div>

      <div className="grid gap-5 xl:sticky xl:top-4">
        <section className={card}>
          <h2 className="text-lg font-extrabold text-[#231e19]">{isAsset ? "الصور" : "الصورة"}</h2>
          <p className="mt-1 text-xs font-bold text-[#8A7D70]">{isAsset ? "حتى 8 صور، الأولى هي الرئيسية. " : ""}JPG أو PNG أو WebP حتى 8MB.</p>
          {pictures.length ? (
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {pictures.map((picture, index) => (
                <li key={"url" in picture ? picture.url : picture.file.name + index} className="relative">
                  <Thumbnail picture={picture} index={index} />
                  {isAsset && pictures.length > 1 && (
                    index === 0 ? <span className="block pt-2 text-center text-xs font-bold text-[#896041]">الرئيسية</span> :
                      <button type="button" onClick={() => {
                        setSaved(null);
                        setPictures([picture, ...pictures.filter((_, i) => i !== index)]);
                      }} aria-label={"تعيين الصورة " + (index + 1) + " كرئيسية"} className="w-full py-2 text-xs font-bold underline">تعيين كرئيسية</button>
                  )}
                  <button type="button" onClick={() => {
                    setError("");
                    setSaved(null);
                    setPictures((current) => current.filter((_, position) => position !== index));
                  }} aria-label={`حذف الصورة ${index + 1}`} className="absolute end-1 top-1 grid size-8 place-items-center rounded-full bg-white/95 text-[#B42318] shadow">
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <label className="mt-3 flex min-h-14 cursor-pointer bg-[#faf9f6] focus-within:ring-2 focus-within:ring-[#896041] items-center justify-center gap-2 rounded-lg border border-dashed border-[#A7815E]/60 text-sm font-extrabold text-[#8F6B4C]">
            <ImagePlus className="size-4" />
            {isAsset ? "إضافة صور" : pictures.length ? "تغيير الصورة" : "إضافة صورة"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple={isAsset} className="sr-only" onChange={(event) => { addPictures(event.target.files); event.target.value = ""; }} />
          </label>
        </section>

        <section className={card}>
          <label className="grid gap-1.5 text-sm font-extrabold text-[#3B332C]">
            الظهور
            <select name="status" value={status} onChange={(event) => setStatus(event.currentTarget.value)} className={control}>
              {statuses.map((status) => <option key={status} value={status}>{statusLabels[status] ?? status}</option>)}
            </select>
          </label>
          <p className="mt-3 text-sm leading-6 text-[#665c53]">
            {status === "approved" ? "سيظهر هذا السجل للزوار عند الحفظ." : "لن يظهر هذا السجل للزوار عند الحفظ."}
          </p>
          <button type="submit" disabled={Boolean(busy)} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#896041] text-sm font-extrabold text-white transition hover:bg-[#65432a] disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {busy || (status === "draft" ? "حفظ كمسودة" : status === "approved" && saved?.status !== "approved" && listing?.status !== "approved" ? isAsset ? "نشر الأصل" : "نشر المساهمة" : "حفظ التعديلات")}
            {!busy && <ArrowLeft size={17}/>}
          </button>
          <Link href={listHref} className="mt-2 grid h-11 place-items-center rounded-full border border-[#E5DED6] text-sm font-extrabold text-[#3B332C]">العودة للقائمة</Link>
          {error ? <p role="alert" className="mt-3 rounded-lg bg-[#FBECEA] px-3 py-2 text-xs font-extrabold leading-6 text-[#B42318]">{error}</p> : null}
          {saved ? (
            <p role="status" className="mt-3 rounded-lg bg-[#EAF5EE] px-3 py-2 text-xs font-extrabold leading-6 text-[#1E7A44]">
              تم الحفظ.{" "}
              {saved.status === "approved" ? <a href={publicHref} target="_blank" rel="noreferrer" className="underline">عرض في الموقع</a> : "لا يظهر للزوار."}
            </p>
          ) : null}
        </section>
      </div>
      </fieldset>
    </form>
  );
}
