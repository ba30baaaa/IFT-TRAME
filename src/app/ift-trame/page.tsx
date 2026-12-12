import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth-server";
import { IftTramePortal } from "@/components/auth/ift-trame-portal";
import { PortalSkeleton } from "@/components/auth/portal-skeleton";

export const metadata: Metadata = { title: "Connexion à IFT-TRAME", robots: { index: false, follow: false } };

async function PortalAccess() {
  if (await getServerSession()) redirect("/dashboard");
  return <IftTramePortal />;
}

export default function PortalPage() {
  return <Suspense fallback={<PortalSkeleton />}><PortalAccess /></Suspense>;
}
