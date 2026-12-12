export function communityPublication<T extends { partnershipStatus: string; isPublic: boolean }>(data: T): T {
  return data.partnershipStatus === "archivee" ? { ...data, isPublic: false } : data;
}

export function isEventPublished(event: { isPublic: boolean; status: string; startDate: Date }, community: { isPublic: boolean; partnershipStatus: string } | undefined, now: number) {
  return event.isPublic && event.status === "confirme" && event.startDate.getTime() >= now
    && community?.isPublic === true && community.partnershipStatus === "active";
}
