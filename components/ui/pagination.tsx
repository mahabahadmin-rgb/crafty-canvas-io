import Link from "next/link";

export function Pagination({
  current,
  total,
  href,
}: {
  current: number;
  total: number;
  href: (page: number) => string;
}) {
  if (total <= 1) return null;
  return (
    <nav aria-label="الصفحات" className="mt-10 flex items-center justify-center gap-6">
      {current > 1 && (
        <Link className="text-action" href={href(current - 1)}>
          السابق
        </Link>
      )}
      <span aria-current="page">
        صفحة {current} من {total}
      </span>
      {current < total && (
        <Link className="text-action" href={href(current + 1)}>
          التالي
        </Link>
      )}
    </nav>
  );
}
