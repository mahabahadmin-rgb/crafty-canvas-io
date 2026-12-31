/* global document, window */
import { strict as assert } from "node:assert";
import { chromium } from "playwright";

const baseURL = process.env.MAHABAH_SMOKE_BASE_URL || "http://127.0.0.1:3100";
const hero = [
  "نحول الأصول العقارية إلى",
  "مساهمات عقارية منظمة",
  "وفق أعلى معايير الحوكمة والشفافية والامتثال.",
  "منصة متخصصة في تطوير الأصول العقارية وتحويلها إلى مساهمات عقارية ذات قيمة مستدامة تحقق عوائد مجزية وتنمو عبر الزمن.",
];
const about = [
  "ماذا تقدم مهابة؟",
  "منظومة متكاملة لتحويل الأصول العقارية إلى مساهمات منظمة وفق أعلى معايير الحوكمة والامتثال",
  "تحويل الأصول إلى مساهمات منظمة",
  "دراسة وتحليل الأصول العقارية",
  "هيكلة المساهمات العقارية",
  "إدارة رحلة الطرح والتشغيل",
  "التنسيق مع مزودي الخدمات",
  "المتابعة حتى التخارج وتوزيع العوائد",
];
const trust = [
  "الثقة الرقمية",
  "النفاذ الوطني",
  "واثق",
  "الهيئة العامة للعقار",
  "التوقيع الإلكتروني",
];
const cards = [
  ["استشارة عقارية أولية", "جلسة أولية لفهم الأصل العقاري وتحديد الفرص والتحديات."],
  [
    "استشارة عقارية مفصلة",
    "تحليل متكامل للأصل أو المشروع العقاري يتضمن دراسة الفرص والتحديات والتوصيات الاستثمارية.",
  ],
  ["تقييم عقاري", "تقدير القيمة السوقية للأصل العقاري بواسطة جهة متخصصة."],
  ["توثيق عقد إيجار", "توثيق عقد إيجار بمنصة إيجار بين المؤجر والمستأجر."],
];

async function checkText(container, phrases) {
  for (const phrase of phrases) {
    const match = container.getByText(phrase, { exact: true }).first();
    assert.ok(await match.isVisible(), "Missing text " + phrase);
  }
}

const browser = await chromium.launch({
  args: process.env.MAHABAH_SINGLE_PROCESS ? ["--single-process", "--disable-gpu"] : [],
});
try {
  const page = await browser.newPage({ baseURL });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const links = [];
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 720],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok((await page.goto("/")).ok());
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1050);
    await checkText(page.locator(".hero-script"), hero);
    await checkText(page.locator("#about"), about);
    await checkText(page.locator("#trust"), trust);
    const headings = await page.locator(".home-sections h2").evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          title: node.textContent.trim(),
          center: rect.x + rect.width / 2,
          alignment: window.getComputedStyle(node).textAlign,
          top: rect.top,
        };
      }),
    );
    assert.deepEqual(
      headings.slice(0, 5).map((item) => item.title),
      [
        "الأصول العقارية",
        "المساهمات العقارية",
        "الخدمات العقارية",
        "الثقة الرقمية",
        "الأخبار والمقالات",
      ],
    );
    for (const [i, item] of headings.entries()) {
      assert.ok(Math.abs(item.center - width / 2) < 2, item.title + " centering at " + width);
      assert.equal(item.alignment, "center");
      if (i) assert.ok(item.top > headings[i - 1].top);
    }
    const search = await page.locator("#services .service-search").boundingBox();
    const grid = await page.locator("#services .service-grid").boundingBox();
    assert.ok(search.y + search.height <= grid.y, "Search must appear before cards");
    await checkText(page.locator("#services"), [
      "الخدمات العقارية",
      "نقدم لك حلولاً متكاملة لإدارة وتطوير أصولك العقارية باحترافية",
    ]);
    for (const [i, [title, copy]] of cards.entries()) {
      const card = page.locator("#services .service-grid a").nth(i);
      await checkText(card, ["0" + (i + 1), title, copy, "عرض التفاصيل"]);
      if (width === 1440) links.push(await card.getAttribute("href"));
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    console.log(width, "copy, order, overflow passed");
    const footer = page.locator(".site-footer");
    await checkText(footer, [
      "تواصل معنا",
      "استكشف مهابة",
      "الأسئلة الشائعة",
      "سياسة الخصوصية",
      "إخلاء المسؤولية",
    ]);
    if (width === 320) continue;
    await page.screenshot({ path: "tmp/landing-" + width + ".jpg", quality: 92 });
    if (width === 1440) {
      await page.setViewportSize({ width, height: 1500 });
      for (const id of ["assets", "contributions", "services", "trust", "media", "about"]) {
        await page
          .locator("#" + id)
          .evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(500);
        await page
          .locator("#" + id)
          .screenshot({ path: "tmp/landing-" + id + ".jpg", quality: 92 });
      }
    }
    await footer.scrollIntoViewIfNeeded();
    await footer.screenshot({ path: "tmp/landing-footer-" + width + ".jpg", quality: 92 });
    await footer.getByRole("link", { name: "العودة إلى أعلى الصفحة" }).click();
    await page.waitForFunction(() => window.scrollY < 5);
    await page.locator(".slide-previews button").nth(1).click();
    await page.locator(".hero-frame.is-current img[src*='district']").waitFor();
    await checkText(page.locator(".hero-script"), hero);
  }
  await page.setViewportSize({ width: 1280, height: 820 });
  const stages = page.locator(".process-content button");
  assert.equal(await stages.count(), 6);
  await stages.first().click();
  assert.equal(await stages.first().getAttribute("aria-expanded"), "false");
  for (const stage of await stages.all()) {
    await stage.click();
    assert.equal(await stage.getAttribute("aria-expanded"), "true");
    await page.locator(".process-pan .selected img").evaluate((img) => img.decode());
  }
  await page.getByRole("button", { name: "المرحلة التالية" }).click();
  assert.equal(await stages.first().getAttribute("aria-expanded"), "true");
  console.log("All six stages and footer navigation passed");
  const specialty = "المقيّم العقاري المعتمد";
  await page.locator("#home-service").selectOption({ label: specialty });
  await page.locator(".service-search button").click();
  await page.waitForURL(
    (url) =>
      url.pathname === "/services" &&
      url.searchParams.get("type") === specialty &&
      url.hash === "#catalog",
  );
  await checkText(page.locator("#catalog"), ["تقييم عقاري"]);
  console.log("Specialty search passed");
  for (const [index, href] of links.entries()) {
    assert.ok((await page.goto(href)).ok(), href);
    const title = await page.locator("h1").innerText();
    assert.equal(title, cards[index][0]);
    await page.locator("a[href^='/request-study?service=']").click();
    const select = page.locator("select[name=serviceType]");
    await select.waitFor();
    assert.equal(await select.inputValue(), title);
    console.log(title, "detail and request passed");
  }
  await page.goto("/services");
  await checkText(page.locator("main"), ["لماذا خدمات مهابة؟", "خطوات طلب الخدمة"]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
