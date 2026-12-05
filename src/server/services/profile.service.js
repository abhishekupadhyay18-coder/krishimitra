import { prisma } from "../lib/prisma.js";
import { USER_SELECT } from "../lib/userSelect.js";
import { HttpError } from "../utils/httpError.js";
import { toPublicUser } from "../utils/serializers.js";

const BASIC_KEYS = ["name", "mobile", "state", "district", "landSize"];
const EXTRA_KEYS = [
  "village",
  "farmName",
  "farmLocation",
  "soilType",
  "irrigationSource",
  "currentCrop",
  "cropStage",
  "preferredLanguage",
];

function pick(input, keys) {
  const out = {};
  for (const key of keys) {
    if (input[key] !== undefined)
      out[key] = input[key] === "" ? null : input[key];
  }
  return out;
}

export async function getProfile(userId) {
  const [user, profile] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: USER_SELECT }),
    prisma.farmerProfile.findUnique({ where: { userId } }),
  ]);
  return {
    user: toPublicUser(user),
    profile: profile ? stripProfile(profile) : null,
  };
}

function stripProfile(p) {
  return {
    village: p.village,
    farmName: p.farmName,
    farmLocation: p.farmLocation,
    soilType: p.soilType,
    irrigationSource: p.irrigationSource,
    currentCrop: p.currentCrop,
    cropStage: p.cropStage,
    preferredLanguage: p.preferredLanguage,
  };
}

export async function updateProfile(userId, input) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_SELECT,
  });

  // State decides which State Admin controls this farmer, so it is locked once submitted/approved.
  if (input.state && input.state !== user.state) {
    const pending = await prisma.approvalRecord.count({
      where: { farmerId: userId, status: "PENDING" },
    });
    if (user.approvalStatus === "APPROVED" || pending > 0) {
      throw new HttpError(
        409,
        "STATE_LOCKED",
        "State cannot be changed once your application is submitted or approved",
      );
    }
  }

  const userData = pick(input, BASIC_KEYS);
  const profileData = pick(input, EXTRA_KEYS);
  if (userData.name === null) delete userData.name;

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: userData }),
    prisma.farmerProfile.upsert({
      where: { userId },
      update: profileData,
      create: { userId, ...profileData },
    }),
  ]);
  return getProfile(userId);
}
