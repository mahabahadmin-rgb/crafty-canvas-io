"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ArrowLeft, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { ContactFields, RequestIntro } from "./form-page";
import styles from "./form-page.module.css";

const inquiries = ["استفسار عام", "أصل عقاري", "مساهمة عقارية", "خدمة عقارية", "شراكة", "دعم فني"];

export function ContactPageContent() {
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    setLoading(true);
    setError("");
    setReceipt("");
    try {
      const response = await fetch("/api/contact", { method: "POST", body: new FormData(form) });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.persisted !== true) {
        setError(data?.error || "تعذر تأكيد استلام رسالتك. تحقق من البيانات وحاول مجدداً.");
        return;
      }
      setReceipt(data.reference || "sent");
      form.reset();
    } catch {
      setError("تعذر تأكيد استلام الرسالة. تحقق من اتصالك أو تواصل معنا هاتفياً.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <RequestIntro
        title="تواصل معنا"
        copy="للاستفسار عن أصل أو مساهمة عقارية، أرسل سؤالك إلى فريق مهابة أو تواصل معنا مباشرة."
        image="/images/courtyard.webp"
      >
        <div className={styles.channels}>
          <a href="tel:0510515010"><Phone size={18} /><bdi>0510515010</bdi></a>
          <a href="mailto:info@mahabah.sa"><Mail size={18} /><bdi>info@mahabah.sa</bdi></a>
          <span><MapPin size={18} />الرياض، المملكة العربية السعودية</span>
        </div>
      </RequestIntro>
      <form onSubmit={onSubmit} onChange={() => setReceipt("")} className={styles.panel} aria-busy={loading}>
        <fieldset disabled={loading}>
          <legend>كيف نساعدك؟</legend>
          <ContactFields />
          <div className={styles.fields + " mt-5"}>
            <label className={styles.full}>موضوع الرسالة
              <select name="inquiryType">{inquiries.map(item => <option key={item}>{item}</option>)}</select>
            </label>
            <label className={styles.full}>رسالتك
              <textarea name="description" rows={5} minLength={10} required placeholder="اكتب استفسارك في 10 أحرف على الأقل" />
            </label>
          </div>
          {receipt && <p className={styles.info} role="status">
            استلمنا رسالتك وسنتواصل معك عبر بياناتك المسجّلة.
            {receipt !== "sent" && <strong>رقم المتابعة <bdi>{receipt}</bdi></strong>}
          </p>}
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            <button type="submit" className={styles.primary}>
              {loading ? <Loader2 className="animate-spin" size={18} /> : null}
              {loading ? "جارٍ الإرسال" : "إرسال الرسالة"}
              {!loading && <ArrowLeft size={18} />}
            </button>
          </div>
        </fieldset>
        <div className="mt-7 flex flex-wrap gap-4 border-t border-line pt-5 text-sm">
          <Link href="/submit-asset">إضافة أصل عقاري</Link>
          <Link href="/request-study">طلب خدمة عقارية</Link>
        </div>
      </form>
    </div>
  );
}
