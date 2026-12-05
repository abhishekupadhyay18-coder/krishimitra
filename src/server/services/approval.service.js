import { prisma } from "../lib/prisma.js";
import { USER_SELECT } from "../lib/userSelect.js";
import { HttpError } from "../utils/httpError.js";
import { deriveApplicationState } from "../utils/applicationState.js";
import { isProfileComplete } from "../utils/serializers.js";

export async function getApprovalStatus(userId) {
  const [user, latest] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: USER_SELECT }),
    prisma.approvalRecord.findFirst({
      where: { farmerId: userId },
      orderBy: { submittedAt: "desc" },
    }),
  ]);
  const applicationState = deriveApplicationState(user.approvalStatus, latest);
  return {
    approvalStatus: user.approvalStatus,
    applicationState,
    rejectionReason:
      applicationState === "REJECTED" && latest?.status === "REJECTED"
        ? latest.reason
        : null,
    profileComplete: isProfileComplete(user),
    submittedAt: latest?.submittedAt ?? null,
    reviewedAt: latest?.reviewedAt ?? null,
  };
}

/** Submit (or resubmit after rejection). Status is decided here on the server, never by the client. */
export async function submitForApproval(userId) {
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: USER_SELECT,
    });
    if (!isProfileComplete(user)) {
      throw new HttpError(
        400,
        "PROFILE_INCOMPLETE",
        "Please complete your mobile number, state, district and land size first",
      );
    }
    if (user.approvalStatus === "APPROVED") {
      throw new HttpError(
        409,
        "ALREADY_APPROVED",
        "Your account is already approved",
      );
    }
    const pending = await tx.approvalRecord.findFirst({
      where: { farmerId: userId, status: "PENDING" },
    });
    if (pending)
      throw new HttpError(
        409,
        "ALREADY_SUBMITTED",
        "Your application is already submitted",
      );

    await tx.user.update({
      where: { id: userId },
      data: { approvalStatus: "PENDING" },
    });
    await tx.approvalRecord.create({
      data: { farmerId: userId, status: "PENDING" },
    });
  });
  return getApprovalStatus(userId);
}
