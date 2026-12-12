export function conventionExpiry(convention: { status: "brouillon" | "active" | "a_renouveler" | "expiree"; endDate: Date; renewalAlertDays: number }, now = Date.now()) {
  const remainingMs = convention.endDate.getTime() - now;
  const daysRemaining = Math.ceil(remainingMs / 86400000);
  const effectiveStatus = convention.status === "brouillon" ? "brouillon"
    : remainingMs < 0 ? "expiree"
    : convention.status === "a_renouveler" || daysRemaining <= convention.renewalAlertDays ? "a_renouveler" : convention.status;
  return { daysRemaining, effectiveStatus, hasRenewalAlert: convention.status !== "brouillon" && daysRemaining <= convention.renewalAlertDays };
}
