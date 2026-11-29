"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Estado en vivo: vuelve a pedir la página mientras la pestaña esté a la vista. */
export function Refrescar({ cada = 4000 }: { readonly cada?: number }) {
  const router = useRouter();
  useEffect(() => {
    const reloj = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, cada);
    return () => clearInterval(reloj);
  }, [router, cada]);
  return null;
}
