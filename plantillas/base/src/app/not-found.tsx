import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-3 px-4">
      <h1 className="text-2xl font-bold">Esta página no existe</h1>
      <Link href="/" className="underline">Volver al inicio</Link>
    </main>
  );
}
