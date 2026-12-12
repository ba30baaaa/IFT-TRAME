import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-server";
import { dashboardSections } from "@/lib/validations/dashboard";
import { BusinessError } from "@/server/result";
import { getDashboardData } from "@/server/queries/dashboard";
import { DashboardWorkspace } from "@/components/dashboard/dashboard-workspace";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import type { NavigationItem } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = { title: "IFT-TRAME — Espace équipe", robots: { index: false, follow: false } };

async function ProtectedDashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await requireAuth().catch((error: unknown) => {
    if (error instanceof BusinessError && error.code === "UNAUTHENTICATED") redirect("/ift-trame");
    throw error;
  });
  if (actor.user.role !== "admin_institut" && actor.user.role !== "responsable_communaute") redirect("/acces-refuse");
  const params = await searchParams;
  const requested = dashboardSections.find((section) => section === params.section) ?? "overview";
  if (["conventions", "agents", "users", "audit"].includes(requested) && actor.user.role !== "admin_institut") redirect("/acces-refuse");
  const data = await getDashboardData();
  const navigation: NavigationItem[] = [
    { section: "overview", label: "Vue d’ensemble" }, { section: "events", label: "Événements", count: data.events.length },
    { section: "communities", label: "Communautés", count: data.communities.length }, { section: "reports", label: "Comptes rendus", count: data.reports.length },
  ];
  if (data.restricted) navigation.push(
    { section: "conventions", label: "Conventions", count: data.restricted.conventions.filter((item) => item.hasRenewalAlert).length },
    { section: "agents", label: "Agents IA (RAG)", count: data.restricted.documents.filter((item) => !item.isValidated).length },
    { section: "users", label: "Utilisateurs & rôles", count: data.restricted.users.length }, { section: "audit", label: "Journal d’audit" },
  );
  return <DashboardWorkspace data={data} navigation={navigation} initialSection={requested} initialId={typeof params.id === "string" ? params.id : undefined} />;
}

export default function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Suspense fallback={<DashboardSkeleton />}><ProtectedDashboard searchParams={searchParams} /></Suspense>;
}
