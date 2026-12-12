import { LoadingRegion, Skeleton, SkeletonLines } from "@/components/ui/skeleton";

export default function Loading() {
  return <LoadingRegion label="Chargement de la page d’accès" className="min-h-dvh bg-[#F4F3EF] px-4 py-12"><div className="mx-auto max-w-lg space-y-5 border border-[#0E0E0E] p-6"><Skeleton className="h-9 w-48" /><SkeletonLines /><Skeleton className="h-11 w-40" /></div></LoadingRegion>;
}
