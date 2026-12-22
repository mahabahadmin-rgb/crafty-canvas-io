import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  height = 64,
  imageClassName,
  priority = false,
  src = "/brand/mahabah-logo-transparent.png",
  beta = false,
}: {
  className?: string;
  height?: number;
  imageClassName?: string;
  priority?: boolean;
  src?: string;
  beta?: boolean;
}) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label="مهابة الرئيسية">
      <Image
        src={src}
        alt="مهابة لإدارة المساهمات العقارية"
        width={822}
        height={731}
        priority={priority}
        unoptimized
        sizes="(max-width: 768px) 96px, 132px"
        style={{ height, width: "auto" }}
        className={cn("object-contain", imageClassName)}
      />
      {beta ? <BetaBadge /> : null}
    </Link>
  );
}

export function BetaBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full border border-[#A7815E]/45 bg-[#A7815E]/10 px-2.5 text-[11px] font-extrabold leading-none text-[#8F6B4C]", className)}>
      تجريبي
    </span>
  );
}
