import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export function PortalSkeleton() {
  return <LoadingRegion label="Chargement du portail de connexion" className="flex min-h-dvh flex-col bg-[#F4F3EF]">
    <div className="flex h-16 items-center justify-between border-b border-[#0E0E0E]/15 px-4 sm:px-8"><Skeleton className="h-8 w-40" /><Skeleton className="h-4 w-32" /></div>
    <div className="flex flex-1 items-center justify-center px-4 py-8"><div className="w-full max-w-lg space-y-6 border border-[#0E0E0E] p-5 sm:p-8">
      <Skeleton className="h-3 w-40" /><Skeleton className="h-9 w-4/5" /><Skeleton className="h-4 w-full" />
      <div className="grid gap-3 sm:grid-cols-2"><Skeleton accent className="h-32" /><Skeleton className="h-32" /></div>
      {[0, 1].map((item) => <div key={item} className="space-y-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-11 w-full border border-[#0E0E0E]/10" /></div>)}
      <Skeleton accent className="h-12 w-full rounded-full" /><Skeleton className="h-3 w-4/5" />
    </div></div>
  </LoadingRegion>;
}
