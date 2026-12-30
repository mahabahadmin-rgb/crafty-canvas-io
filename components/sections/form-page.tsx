"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useEffect, useState, useRef } from "react";
import {
  ArrowLeft, CheckCircle2, CloudUpload, Eye, FileText, Loader2, Save, X,
} from "lucide-react";
import type { ServiceItem } from "@/lib/data/services";
import styles from "./form-page.module.css";

export type FormPageContact = { fullName: string; mobile: string; email: string };
type ServiceOption = Pick<ServiceItem, "id" | "slug" | "titleAr" | "descriptionAr" | "durationAr">;
type Props = {
  mode: "submit" | "study";
  currentUser?: FormPageContact | null;
  accountId?: string;
  services?: ServiceOption[];
  initialService?: string;
  catalogError?: boolean;
};

const assetTypes = ["أرض خام", "أرض سكنية", "أرض تجارية", "أرض صناعية", "أرض زراعية", "أصل قائم", "مشروع متعثر"];
const cities = ["الرياض", "جدة", "الدمام", "الخبر", "مكة المكرمة", "المدينة المنورة", "الطائف", "أبها", "بريدة", "تبوك"];
const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const labels: Record<string, string> = {
  serviceType: "الخدمة", requestTitle: "عنوان الطلب", deedNumber: "رقم الصك", deedDate: "تاريخ الصك",
  area: "المساحة (م²)", assetType: "نوع الأصل", assetName: "اسم الأصل", city: "المدينة",
  district: "الحي", frontage: "الواجهة", mapUrl: "رابط الموقع", description: "الوصف",
  fullName: "الاسم الكامل", mobile: "رقم الجوال", email: "البريد الإلكتروني",
};

export function ContactFields({ contact }: { contact?: FormPageContact | null }) {
  return (
    <div className={styles.fields}>
      <label className={styles.full}>الاسم الكامل
        <input name="fullName" required minLength={2} autoComplete="name" defaultValue={contact?.fullName} />
      </label>
      <label>رقم الجوال
        <input name="mobile" type="tel" dir="ltr" required autoComplete="tel" minLength={8} pattern="[+0-9٠-٩۰-۹ ]{8,20}" placeholder="05xxxxxxxx" defaultValue={contact?.mobile} />
      </label>
      <label>البريد الإلكتروني
        <input name="email" type="email" dir="ltr" required autoComplete="email" placeholder="name@example.com" defaultValue={contact?.email} />
      </label>
    </div>
  );
}

export function RequestIntro({ title, copy, image, children }: { title: string; copy: string; image: string; children?: React.ReactNode }) {
  return (
    <header className={styles.intro}>
      <nav aria-label="مسار الصفحة"><Link href="/">الرئيسية</Link> / {title}</nav>
      <h1>{title}</h1>
      <p>{copy}</p>
      <div className={styles.photo}>
        <Image src={image} alt="" fill priority sizes="(min-width: 900px) 36vw, 96vw" className="object-cover" />
      </div>
      {children}
    </header>
  );
}

function details(form: HTMLFormElement) {
  const data = new FormData(form);
  return Object.keys(labels).flatMap((name): [string, string][] => {
    const value = data.get(name);
    return typeof value === "string" && value.trim() ? [[name, value.trim()]] : [];
  });
}

function Summary({ entries }: { entries: [string, string][] }) {
  return (
    <dl className={styles.summary}>
      {entries.map(([key, value]) => (
        <div key={key}><dt>{labels[key]}</dt><dd dir="auto">{value || "—"}</dd></div>
      ))}
    </dl>
  );
}

function readDraft(key: string) {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(entries)) return [];
    return entries.filter((item): item is [string, string] =>
      Array.isArray(item) && Object.hasOwn(labels, item[0]) && typeof item[1] === "string"
    );
  } catch {
    return [];
  }
}

export function FormPage({ mode, currentUser, accountId, services = [], initialService, catalogError }: Props) {
  const asset = mode === "submit";
  const draftKey = "mahabah-draft:/" + (asset ? "submit-asset" : "request-study") + (accountId ? ":" + accountId : "");
  const formRef = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [service, setService] = useState(initialService ?? "");
  const selected = services.find((item) => item.titleAr === service);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [preview, setPreview] = useState<[string, string][]>([]);
  const [hasDraft, setHasDraft] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ warning?: string } | null>(null);

  useEffect(() => {
    setHasDraft(readDraft(draftKey).length > 0);
  }, [draftKey]);

  useEffect(() => {
    if (receipt) document.getElementById("receipt")?.focus();
  }, [receipt]);

  function restoreDraft() {
    const form = formRef.current;
    if (!form) return;
    for (const [key, value] of readDraft(draftKey)) {
      if (key === "serviceType") {
        if (services.some((item) => item.titleAr === value)) setService(value);
        continue;
      }
      const field = form.elements.namedItem(key);
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
        field.value = value;
      }
    }
    setNotice("استعدنا المسودة. أعد اختيار المرفقات التي تريد إرسالها.");
    setHasDraft(false);
  }

  function removeDraft() {
    try {
      localStorage.removeItem(draftKey);
      setHasDraft(false);
      setNotice("");
      return true;
    } catch {
      setNotice("تعذر حذف المسودة من هذا الجهاز.");
      return false;
    }
  }

  function saveDraft() {
    if (!formRef.current) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(details(formRef.current)));
      setHasDraft(true);
      setNotice("حُفظت المسودة على هذا الجهاز دون المرفقات.");
    } catch {
      setNotice("تعذر حفظ المسودة في هذا المتصفح.");
    }
  }

  function addFiles(chosen: File[]) {
    const invalid = chosen.find(file => !allowedTypes.includes(file.type) || !file.size || file.size > 10 * 1024 * 1024);
    if (invalid) return setUploadError("تعذر إضافة «" + invalid.name + "». تأكد من نوع الملف وحجمه.");
    setUploadError("");
    setFiles((current) => [...current, ...chosen.filter(file => !current.some(
      old => old.name === file.name && old.size === file.size && old.lastModified === file.lastModified,
    ))]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    const body = new FormData(event.currentTarget);
    body.set("intent", "submit");
    // Preserve precision when an Arabic keyboard inserts a decimal separator.
    body.set("area", String(body.get("area")).replace("٫", "."));
    for (const file of files) body.append("files", file);
    try {
      const response = await fetch(asset ? "/api/submit-asset" : "/api/request-study", { method: "POST", body });
      const data = await response.json().catch(() => null);
      if (data?.persisted !== true) {
        setError(data?.error || "تعذر تأكيد حفظ الطلب. راجع البيانات وحاول مرة أخرى.");
        return;
      }
      const cleared = removeDraft();
      const uploadIssue = data.warning || (!response.ok && (data.error || "تعذر حفظ بعض المرفقات."));
      setReceipt({ warning: [uploadIssue, !cleared && "تعذر حذف المسودة من هذا المتصفح."].filter(Boolean).join(" ") });
    } catch {
      setError("تعذر تأكيد استلام الطلب. تحقق من الاتصال أو تواصل معنا قبل إعادة الإرسال.");
    } finally {
      setLoading(false);
    }
  }

  if (receipt) return (
    <section id="receipt" tabIndex={-1} className={styles.receipt}>
      <CheckCircle2 size={48} />
      <h1>{asset ? "استلمنا بيانات الأصل" : "استلمنا طلب الخدمة"}</h1>
      <p>سيراجع فريق مهابة الطلب ويتواصل معك بشأن الخطوة التالية.</p>
      {receipt.warning && <p role="alert">{receipt.warning} <Link href="/contact">تواصل معنا</Link></p>}
      <Link href="/" className={styles.primary}>العودة للرئيسية <ArrowLeft size={18} /></Link>
    </section>
  );

  return (
    <div className={styles.page}>
      <RequestIntro
        title={asset ? "إضافة أصل عقاري" : "طلب خدمة عقارية"}
        image={asset ? "/images/district.webp" : "/images/studio.webp"}
        copy={asset ? "جهّز رقم الصك وتاريخه ومساحة الأصل. سيراجع فريق مهابة البيانات ويتواصل معك لدراسة خيارات التطوير." : "حدّد الخدمة التي تحتاجها وأخبرنا عن الأصل. سنتواصل معك لتوضيح نطاق العمل والخطوات التالية."}
      >
        <p>تحتاج إلى مساعدة؟ <Link href="/contact">تواصل معنا</Link></p>
      </RequestIntro>
      {!asset && !services.length ? (
        <div className={styles.panel} role="status">
          <h2>{catalogError ? "تعذر تحميل الخدمات" : "لا توجد خدمات متاحة حالياً"}</h2>
          <p className="mt-4">يمكنك <Link href="/contact">التواصل معنا</Link> للاستفسار عن الخدمة التي تحتاجها.</p>
          {catalogError && <button className={styles.secondary} onClick={() => window.location.reload()}>إعادة المحاولة</button>}
        </div>
      ) : (
        <form ref={formRef} onSubmit={submit} className={styles.panel} aria-busy={loading}>
          {hasDraft && <div className={styles.draft}>
            <span>لديك مسودة محفوظة على هذا الجهاز</span>
            <button type="button" onClick={restoreDraft}>استعادة</button>
            <button type="button" onClick={removeDraft}>حذف المسودة</button>
          </div>}
          <fieldset disabled={loading}>
            <legend><span>01</span>{asset ? "بيانات الصك" : "الخدمة المطلوبة"}</legend>
            <div className={styles.fields}>
              {asset ? <>
                <label>رقم الصك<input name="deedNumber" inputMode="numeric" required pattern=".*\S.*" /></label>
                <label>تاريخ الصك<input type="date" name="deedDate" required /></label>
              </> : <>
                <label className={styles.full}>الخدمة العقارية
                  <select name="serviceType" required value={service} onChange={(event) => setService(event.currentTarget.value)}>
                    <option value="" disabled>اختر الخدمة</option>
                    {services.map((item) => <option key={item.id} value={item.titleAr}>{item.titleAr}</option>)}
                  </select>
                </label>
                {selected && <p className={styles.info} aria-live="polite">{selected.descriptionAr} {selected.durationAr && <strong>المدة التقديرية {selected.durationAr}</strong>}</p>}
                <label className={styles.full}>عنوان الطلب<input name="requestTitle" placeholder="مثال، دراسة جدوى لمشروع سكني" required /></label>
              </>}
            </div>
          </fieldset>
          <fieldset disabled={loading}>
            <legend><span>02</span>تفاصيل الأصل</legend>
            <div className={styles.fields}>
              <label>نوع الأصل
                <select name="assetType" required defaultValue="">
                  <option value="" disabled>اختر نوع الأصل</option>
                  {assetTypes.map(type => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label>مساحة {asset ? "الصك" : "الأصل"} (م²)
                <input name="area" required inputMode="decimal" placeholder="2,500" dir="ltr" pattern="(?=.*[1-9١-٩۱-۹])(?:[0-9٠-٩۰-۹]+|[0-9٠-٩۰-۹]{1,3}(?:[,٬][0-9٠-٩۰-۹]{3})+)(?:[.٫][0-9٠-٩۰-۹]+)?" title="أدخل مساحة أكبر من صفر" />
              </label>
              <label>المدينة {asset && "(اختياري)"}
                <input name="city" required={!asset} list="city-options" minLength={2} placeholder="اختر المدينة أو اكتب اسمها" />
                <datalist id="city-options">{cities.map(city => <option key={city} value={city} />)}</datalist>
              </label>
              {asset && <>
                <label>الحي (اختياري)<input name="district" /></label>
                <label>اسم الأصل (اختياري)<input name="assetName" /></label>
                <label>الواجهة (اختياري)
                  <select name="frontage" defaultValue=""><option value="">اختر الواجهة</option>
                    {["شمالية", "جنوبية", "شرقية", "غربية"].map(side => <option key={side}>{side}</option>)}
                  </select>
                </label>
                <label className={styles.full}>رابط الموقع (اختياري)
                  <input type="url" pattern="https?://.+" dir="ltr" name="mapUrl" placeholder="https://maps.google.com/…" />
                </label>
              </>}
              <label className={styles.full}>{asset ? "وصف الأصل (اختياري)" : "وصف الطلب"}
                <textarea name="description" rows={4} minLength={asset ? undefined : 10} required={!asset}
                  placeholder={asset ? "اذكر ما يميز الأصل وإمكانات تطويره" : "وضّح هدفك من الخدمة في 10 أحرف على الأقل"} />
              </label>
            </div>
          </fieldset>
          <fieldset disabled={loading}>
            <legend><span>03</span>بيانات التواصل</legend>
            {asset && currentUser ? <>
              <p className={styles.hint}>سنتواصل معك عبر البيانات المسجّلة في حسابك.</p>
              <Summary entries={Object.entries(currentUser).filter(([key]) => Object.hasOwn(labels, key))} />
            </> : <ContactFields contact={currentUser} />}
          </fieldset>
          <fieldset disabled={loading}>
            <legend><span>04</span>المرفقات (اختياري)</legend>
            <label className={styles.drop}>
              <CloudUpload size={28} /> اختر ملفات من جهازك
              <span>صور أو مستندات حتى 10 ميجابايت للملف الواحد <bdi>PDF, JPG, PNG, WebP</bdi></span>
              <input type="file" className="sr-only" multiple accept={allowedTypes.join(",")}
                onChange={(event) => { addFiles(Array.from(event.target.files || [])); event.target.value = ""; }} />
            </label>
            {uploadError && <p role="alert">{uploadError}</p>}
            {files.map((file, index) => <div className={styles.file} key={index}>
              <FileText size={18} /><bdi>{file.name}</bdi>
              <button type="button" aria-label={"إزالة " + file.name} onClick={() => setFiles(files.filter((_, i) => i !== index))}><X size={18} /></button>
            </div>)}
          </fieldset>
          <fieldset disabled={loading}>
            <legend><span>05</span>المراجعة والإرسال</legend>
            {asset && <>
              <label className={styles.check}><input required type="checkbox" />أقر بصحة البيانات المدخلة.</label>
              <label className={styles.check}><input required type="checkbox" />
                <span>أوافق على <Link target="_blank" href="/terms">الشروط والأحكام</Link> و<Link target="_blank" href="/privacy">سياسة الخصوصية</Link>.</span>
              </label>
            </>}
            <p className={styles.hint}>عند حفظ مسودة، تبقى البيانات في هذا المتصفح دون المرفقات. استخدم جهازك الشخصي فقط.</p>
            {notice && <p className={styles.info} role="status">{notice}</p>}
            {error && <p role="alert">{error}</p>}
            <div className={styles.actions}>
              <button type="submit" className={styles.primary}>
                {loading ? <Loader2 className="animate-spin" size={18} /> : null}
                {loading ? "جارٍ الإرسال" : asset ? "إرسال للمراجعة" : "إرسال الطلب"}
                {!loading && <ArrowLeft size={18} />}
              </button>
              <button type="button" className={styles.secondary} onClick={() => {
                if (!formRef.current) return;
                setPreview(details(formRef.current));
                dialog.current?.showModal();
              }}><Eye size={17} /> معاينة الطلب</button>
              <button type="button" className={styles.secondary} onClick={saveDraft}><Save size={17} />حفظ كمسودة</button>
            </div>
          </fieldset>
        </form>
      )}
      <dialog ref={dialog} className={styles.preview} aria-labelledby="preview-heading">
        <h2 id="preview-heading">معاينة الطلب</h2>
        {preview.length ? <Summary entries={preview} /> : <p>لم تُدخل أي بيانات بعد.</p>}
        {asset && currentUser && <Summary entries={Object.entries(currentUser).filter(([key]) => Object.hasOwn(labels, key))} />}
        <p className={styles.hint}>المرفقات ({files.length})</p>
        {files.map((file, i) => <p key={i}><bdi>{file.name}</bdi></p>)}
        <button className={styles.primary} onClick={() => dialog.current?.close()}>العودة إلى الطلب</button>
      </dialog>
    </div>
  );
}
