import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { isSmsConfigured } from './sms/index.js';
import { otpSms } from './sms/templates.js';
import { otp } from './otp.service.js';
import { listExpenses } from './expense.service.js';
import { listWork, createWork } from './workHistory.service.js';
import { chatWithAssistant } from './aiChat.service.js';
import { aiVisibility } from '../utils/familyPermissions.js';

const APPROVED_FARMER = { role: 'FARMER', approvalStatus: 'APPROVED' };

/**
 * Step 1 of family sign-in. The answer is the same whether or not this number was added by a farmer,
 * so it cannot be used to find out who is in someone's family list.
 */
export async function startFamilyLogin({ mobile }) {
  if (!isSmsConfigured()) {
    throw new HttpError(503, 'OTP_UNAVAILABLE', 'Sign-in by mobile OTP is not available right now. Please contact the farmer.');
  }
  const member = await prisma.familyMember.findFirst({ where: { mobileOrEmail: mobile, user: APPROVED_FARMER }, select: { id: true } });
  if (!member) return otp.decoy();
  return otp.issue({ purpose: 'FAMILY_LOGIN', mobile, smsBody: otpSms });
}

/** Step 2: a correct code proves the person holds this number. Returns the mobile for the session. */
export const verifyFamilyLogin = ({ challengeId, code }) => otp.verifyLogin({ challengeId, code });

/** The farms (approved farmers) that have added this mobile number, with the permissions granted. */
export async function listFarmsFor(mobile) {
  const rows = await prisma.familyMember.findMany({
    where: { mobileOrEmail: mobile, user: APPROVED_FARMER },
    select: { name: true, relationship: true, permissions: true, user: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  });
  return rows.map((m) => ({
    farmerId: m.user.id,
    farmerName: m.user.name,
    memberName: m.name,
    relationship: m.relationship,
    permissions: m.permissions,
  }));
}

/** VIEW_FARM. Deliberately leaves out the farmer's email, mobile and account details. */
export async function getFarmOverview(farmerId) {
  const farmer = await prisma.user.findUnique({
    where: { id: farmerId },
    select: {
      name: true,
      state: true,
      district: true,
      landSize: true,
      profile: {
        select: { village: true, farmName: true, farmLocation: true, soilType: true, irrigationSource: true, currentCrop: true, cropStage: true },
      },
    },
  });
  if (!farmer) throw new HttpError(404, 'NOT_FOUND', 'Farm not found');
  return {
    farmerName: farmer.name,
    state: farmer.state,
    district: farmer.district,
    landSize: farmer.landSize == null ? null : Number(farmer.landSize),
    profile: farmer.profile ?? null,
  };
}

export const listFarmExpenses = (farmerId, filters) => listExpenses(farmerId, filters);
export const listFarmWork = (farmerId, filters) => listWork(farmerId, filters);

/** ADD_WORK: add only (no edit or delete). The entry records who added it. */
export const addFarmWork = (farmerId, input, member) => createWork(farmerId, input, `${member.name} (${member.relationship})`);

/** VIEW_AI: the AI only sees the parts of the farm data this person is allowed to see. */
export const chatForFarm = (farmerId, body, member) =>
  chatWithAssistant(farmerId, body, { include: aiVisibility(member.permissions) });
