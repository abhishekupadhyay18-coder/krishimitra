/**
 * Derives what the farmer's application looks like from DB values.
 * DRAFT = account exists but nothing has been submitted for review yet.
 */
export function deriveApplicationState(approvalStatus, latestRecord) {
  if (approvalStatus === "APPROVED") return "APPROVED";
  if (approvalStatus === "REJECTED") return "REJECTED";
  return latestRecord?.status === "PENDING" ? "PENDING" : "DRAFT";
}
