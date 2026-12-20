import Link from "next/link";

export function SubHeader({ title, back = "/" }: { title: string; back?: string }) {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 bg-red-700 px-4 py-4 text-white shadow">
      <Link href={back} aria-label="Volver" className="text-2xl leading-none">
        ←
      </Link>
      <h1 className="text-lg font-bold">{title}</h1>
    </header>
  );
}
