import { requireAdmin } from "@/lib/auth-server";

export default async function Resumen() {
  const admin = await requireAdmin();
  return (
    <>
      <h1 className="text-2xl font-bold">Resumen</h1>
      <p className="text-neutral-600">Entraste como {admin.email}.</p>
    </>
  );
}
