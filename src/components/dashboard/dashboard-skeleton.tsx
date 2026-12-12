import { LoadingRegion, Skeleton, SkeletonLines } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return <LoadingRegion label="Chargement de votre espace sécurisé" className="min-h-dvh bg-[#F4F3EF]">
    <div className="fixed top-3 bottom-3 left-3 hidden w-16 rounded-2xl bg-[#0E0E0E] p-3 md:block"><Skeleton accent className="h-8 w-full" /><div className="mt-6 space-y-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} accent className="h-8 w-full rounded-lg" />)}</div></div>
    <div className="md:pl-[88px]">
      <div className="flex h-14 items-center justify-between border-b border-[#0E0E0E]/15 px-4 md:hidden"><Skeleton className="h-7 w-36" /><Skeleton accent className="size-10 rounded-full" /></div>
      <div className="flex h-16 items-center gap-3 border-b border-[#0E0E0E]/15 px-4 sm:px-8"><Skeleton className="h-9 w-full max-w-xs rounded-full" /><Skeleton accent className="ml-auto size-10 shrink-0 rounded-full" /></div>
      <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-7 sm:px-8 md:py-10">
        <div className="space-y-3"><Skeleton className="h-4 w-48" /><Skeleton className="h-10 w-4/5 max-w-md" /></div>
        <div className="flex flex-wrap gap-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-11 w-32 rounded-full" />)}</div>
        <div className="grid min-w-0 gap-5 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 border border-[#0E0E0E]/15 bg-white p-5 lg:col-span-2"><Skeleton className="h-8 w-3/4" /><div className="grid grid-cols-2 gap-5 sm:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="space-y-3"><Skeleton className="h-3 w-4/5" /><Skeleton accent className="h-12 w-3/4" /></div>)}</div><Skeleton className="h-24 w-full" /><Skeleton className="h-11 w-44 rounded-full" /></div>
          <div className="min-w-0 space-y-6 border border-[#0E0E0E]/15 bg-[#C6D8FF]/25 p-5"><Skeleton className="h-8 w-4/5" />{[0, 1, 2].map((item) => <div key={item} className="flex gap-3"><Skeleton className="size-9 shrink-0 rounded-full" /><div className="min-w-0 flex-1"><SkeletonLines /></div></div>)}</div>
          {[0, 1].map((item) => <div key={item} className={`space-y-5 border border-[#0E0E0E]/15 bg-white p-5 ${item === 1 ? "lg:col-span-2" : ""}`}><Skeleton className="h-7 w-3/4" /><SkeletonLines /></div>)}
        </div>
      </div>
    </div>
  </LoadingRegion>;
}

export function AgentAnswerSkeleton() {
  return <LoadingRegion label="Consultation des sources en cours" className="max-w-xl space-y-4 py-2"><SkeletonLines /><Skeleton accent className="h-8 w-36 rounded-full" /></LoadingRegion>;
}
