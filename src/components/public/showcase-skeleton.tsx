import { LoadingRegion, Skeleton, SkeletonLines } from "@/components/ui/skeleton";

export function ShowcaseSkeleton() {
  return <LoadingRegion label="Chargement de la programmation" className="bg-[#F4F3EF]">
    <div className="public-container py-6 sm:py-10">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        <Skeleton accent className="h-32 md:mt-12 md:h-60" /><Skeleton className="h-32 md:h-64" />
        <Skeleton accent className="col-span-2 h-52 md:h-80" />
      </div>
      <div className="mt-7 space-y-4"><Skeleton className="h-10 w-full max-w-2xl sm:h-16" /><Skeleton className="h-10 w-3/5 max-w-lg sm:h-16" /><Skeleton className="h-4 w-4/5 max-w-xl" /><Skeleton className="h-11 w-44 rounded-full" /></div>
    </div>
    <div className="flex gap-5 border-y border-[#0E0E0E]/15 px-4 py-5" aria-hidden="true">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-5 min-w-0 flex-1" />)}</div>
    <div className="public-container py-10"><Skeleton className="mb-6 h-9 w-48" /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="space-y-5 border border-[#0E0E0E]/15 bg-white p-5"><Skeleton accent className="h-32 w-full" /><Skeleton className="h-6 w-3/4" /><SkeletonLines /></div>)}</div></div>
  </LoadingRegion>;
}

export function PublicPageSkeleton() {
  return <div className="min-h-dvh bg-[#F4F3EF]"><div aria-hidden="true" className="flex h-14 items-center justify-between border-b border-[#0E0E0E]/15 px-4 md:h-[68px] sm:px-8"><Skeleton className="h-8 w-16" /><Skeleton className="h-5 w-40" /></div><ShowcaseSkeleton /></div>;
}
