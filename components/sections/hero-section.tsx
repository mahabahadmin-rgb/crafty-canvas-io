"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

const slides = [
  { image: "riyadh", label: "مدينة الرياض" },
  { image: "district", label: "الحي العمراني" },
  { image: "skyline", label: "أفق الرياض" },
];

const spring = { stiffness: 84, damping: 22, mass: 0.8 };

export function HeroSection() {
  const [scene, setScene] = useState({ index: 0, previous: -1, direction: 1 });
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { amount: 0.6 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);
  const lift = useTransform(scrollYProgress, [0, 0.65], [0, -42]);
  const opacity = useTransform(scrollYProgress, [0.12, 0.56], [1, 0]);
  const pointer = useMotionValue(0);
  const x = useSpring(pointer, spring);
  const { index, previous, direction } = scene;
  const playing = !paused && !hidden && inView && !reduce;

  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  function move(delta: number, manual = true) {
    if (manual) setPaused(true);
    setScene((current) => ({
      index: (current.index + delta + slides.length) % slides.length,
      previous: current.index,
      direction: Math.sign(delta),
    }));
  }

  return (
    <section
      ref={ref}
      className="estate-hero"
      data-direction={direction}
      data-playing={playing}
      aria-label="استكشف مهابة"
      aria-roledescription="عرض شرائح"
      onPointerMove={(event) => {
        if (event.pointerType === "mouse" && !reduce && inView) {
          pointer.set((0.5 - event.clientX / window.innerWidth) * 24);
        }
      }}
      onPointerLeave={() => pointer.set(0)}
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        if (event.target instanceof Element && event.target.closest(".hero-script")) {
          ref.current
            ?.querySelector<HTMLButtonElement>(".slide-previews [aria-current]")
            ?.focus({ preventScroll: true });
        }
        move(event.key === "ArrowLeft" ? 1 : -1);
      }}
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible") && !event.target.closest(".slide-play"))
          setPaused(true);
      }}
      onTouchStart={({ touches }) => {
        touch.current =
          touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
      onTouchEnd={({ changedTouches }) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const dx = changedTouches[0].clientX - start.x;
        const dy = changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.5) move(Math.sign(dx));
      }}
    >
      <motion.div className="hero-frames" style={reduce ? undefined : { x, y, scale }}>
        {slides.map((item, i) => (
          <div
            key={item.image}
            className={`hero-frame ${i === index ? "is-current" : i === previous ? "is-leaving" : ""}`}
          >
            <Image
              src={`/images/${item.image}.webp`}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
            />
          </div>
        ))}
      </motion.div>
      <div className="container-page hero-inner">
        <motion.div className="hero-body" style={reduce ? undefined : { y: lift, opacity }}>
          <div className="hero-script">
            <p className="eyebrow">مهابة لإدارة المساهمات العقارية</p>
            <h1>
              <span>
                <span>نحول الأصول العقارية إلى</span>
              </span>{" "}
              <span>
                <span>مساهمات عقارية منظمة</span>
              </span>
            </h1>
            <p className="hero-closing">وفق أعلى معايير الحوكمة والشفافية والامتثال.</p>
            <p className="hero-intro">
              منصة متخصصة في تطوير الأصول العقارية وتحويلها إلى مساهمات عقارية ذات قيمة مستدامة تحقق
              عوائد مجزية وتنمو عبر الزمن.
            </p>
            <div className="hero-buttons">
              <Link href="/assets" className="action sand">
                استكشف الأصول
                <span>
                  <ArrowLeft />
                </span>
              </Link>
              <Link href="/about" className="action glass">
                تعرّف على مهابة
              </Link>
            </div>
          </div>
        </motion.div>
        <div className="hero-foot">
          <a href="#explore" className="scroll-hint">
            <span>
              <ArrowDown size={17} />
            </span>
            مرّر للاستكشاف
          </a>
          <div className="slide-nav" dir="ltr" role="group" aria-label="التحكم بالشرائح">
            <button
              type="button"
              className="slide-next"
              aria-label="الشريحة التالية"
              onClick={() => move(1)}
            >
              <ArrowLeft />
            </button>
            <button type="button" aria-label="الشريحة السابقة" onClick={() => move(-1)}>
              <ArrowRight />
            </button>
            <div className="slide-previews" dir="rtl">
              {slides.map((item, i) => (
                <button
                  type="button"
                  key={item.image}
                  aria-label={`عرض ${item.label}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => {
                    if (i !== index) move(i - index);
                  }}
                >
                  <Image src={`/images/${item.image}.webp`} fill alt="" sizes="92px" />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="slide-play"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? "تشغيل العرض التلقائي" : "إيقاف العرض التلقائي"}
            >
              <svg viewBox="0 0 44 44" aria-hidden="true" className="play-ring">
                <circle
                  key={index}
                  cx="22"
                  cy="22"
                  r="21"
                  pathLength="1"
                  fill="none"
                  onAnimationEnd={() => {
                    if (playing) move(1, false);
                  }}
                />
              </svg>
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
