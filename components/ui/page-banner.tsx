import Image from "next/image";

export function PageBanner({
  title,
  description,
  image,
  children,
}: {
  title: string;
  description: string;
  image: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="page-banner">
      <Image src={`/images/${image}.webp`} fill priority alt="" sizes="90vw" />
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </header>
  );
}
