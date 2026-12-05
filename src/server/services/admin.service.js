import { prisma } from "../lib/prisma.js";
import { HttpError } from "../utils/httpError.js";
import { deriveApplicationState } from "../utils/applicationState.js";

// Every query below is scoped to the admin's own state IN THE DATABASE QUERY.
const submittedPending = {
  approvalStatus: "PENDING",
  approvalsAsFarmer: { some: { status: "PENDING" } },
};

export async function getStats(state) {
  const base = { role: "FARMER", state };
  const [total, pending, approved, rejected] = await Promise.all([
    prisma.user.count({ where: base }),
    prisma.user.count({ where: { ...base, ...submittedPending } }),
    prisma.user.count({ where: { ...base, approvalStatus: "APPROVED" } }),
    prisma.user.count({ where: { ...base, approvalStatus: "REJECTED" } }),
  ]);
  return { state, total, pending, approved, rejected };
}

export async function listPending(state) {
  const farmers = await prisma.user.findMany({
    where: { role: "FARMER", state, ...submittedPending },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      state: true,
      district: true,
      landSize: true,
      approvalsAsFarmer: {
        where: { status: "PENDING" },
        orderBy: { submittedAt: "desc" },
        take: 1,
        select: { submittedAt: true },
      },
    },
    take: 200,
  });
  return farmers
    .map((f) => ({
      id: f.id,
      name: f.name,
      email: f.email,
      mobile: f.mobile,
      state: f.state,
      district: f.district,
      landSize: f.landSize == null ? null : Number(f.landSize),
      submittedAt: f.approvalsAsFarmer[0]?.submittedAt ?? null,
      status: "PENDING",
    }))
    .sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
}

export async function getFarmer(state, farmerId) {
  const farmer = await prisma.user.findFirst({
    where: { id: farmerId, role: "FARMER", state },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      state: true,
      district: true,
      landSize: true,
      approvalStatus: true,
      createdAt: true,
      profile: {
        select: {
          village: true,
          farmName: true,
          farmLocation: true,
          soilType: true,
          irrigationSource: true,
          currentCrop: true,
          cropStage: true,
        },
      },
      approvalsAsFarmer: {
        orderBy: { submittedAt: "desc" },
        take: 10,
        select: {
          status: true,
          reason: true,
          submittedAt: true,
          reviewedAt: true,
        },
      },
    },
  });
  if (!farmer) throw new HttpError(404, "NOT_FOUND", "Farmer not found"); // same answer for other states: no leak
  const { approvalsAsFarmer, ...rest } = farmer;
  return {
    ...rest,
    landSize: farmer.landSize == null ? null : Number(farmer.landSize),
    applicationState: deriveApplicationState(
      farmer.approvalStatus,
      approvalsAsFarmer[0],
    ),
    history: approvalsAsFarmer,
  };
}

async function review(admin, farmerId, status, reason) {
  await prisma.$transaction(async (tx) => {
    const farmer = await tx.user.findFirst({
      where: { id: farmerId, role: "FARMER", state: admin.state },
      select: { id: true },
    });
    if (!farmer) throw new HttpError(404, "NOT_FOUND", "Farmer not found");

    const updated = await tx.approvalRecord.updateMany({
      where: { farmerId, status: "PENDING" },
      data: {
        status,
        reason: reason ?? null,
        stateAdminId: admin.id,
        reviewedAt: new Date(),
      },
    });
    if (updated.count === 0)
      throw new HttpError(
        409,
        "NOT_PENDING",
        "This application is not waiting for review",
      );

    await tx.user.update({
      where: { id: farmerId },
      data: { approvalStatus: status },
    });
  });
}

export const approveFarmer = (admin, farmerId) =>
  review(admin, farmerId, "APPROVED", null);
export const rejectFarmer = (admin, farmerId, reason) =>
  review(admin, farmerId, "REJECTED", reason);
