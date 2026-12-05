import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { MOBILE_RE } from '../../shared/phone.js';

const MAX_MEMBERS = 20;

function toDTO(m) {
  return {
    id: m.id,
    name: m.name,
    mobileOrEmail: m.mobileOrEmail,
    relationship: m.relationship,
    permissions: m.permissions,
    // Only a mobile number can be used to sign in (by OTP). An email-only member is just a contact.
    canSignIn: MOBILE_RE.test(m.mobileOrEmail),
    isDemo: m.isDemo,
    createdAt: m.createdAt,
  };
}

const duplicate = () => new HttpError(409, 'ALREADY_EXISTS', 'This family member is already added');

export async function listFamily(userId) {
  const members = await prisma.familyMember.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  return { items: members.map(toDTO) };
}

export async function createFamilyMember(userId, input) {
  const count = await prisma.familyMember.count({ where: { userId } });
  if (count >= MAX_MEMBERS) {
    throw new HttpError(409, 'LIMIT_REACHED', `You can add up to ${MAX_MEMBERS} family members`);
  }
  try {
    const created = await prisma.familyMember.create({
      data: {
        userId,
        name: input.name,
        relationship: input.relationship,
        mobileOrEmail: input.mobileOrEmail,
        permissions: [...new Set(input.permissions)],
      },
    });
    return toDTO(created);
  } catch (err) {
    if (err?.code === 'P2002') throw duplicate();
    throw err;
  }
}

export async function updateFamilyMember(userId, id, input) {
  const data = { ...input };
  if (data.permissions) data.permissions = [...new Set(data.permissions)];
  try {
    const result = await prisma.familyMember.updateMany({ where: { id, userId }, data });
    if (result.count === 0) throw new HttpError(404, 'NOT_FOUND', 'Family member not found');
  } catch (err) {
    if (err?.code === 'P2002') throw duplicate();
    throw err;
  }
  const updated = await prisma.familyMember.findFirst({ where: { id, userId } });
  if (!updated) throw new HttpError(404, 'NOT_FOUND', 'Family member not found');
  return toDTO(updated);
}

export async function deleteFamilyMember(userId, id) {
  const result = await prisma.familyMember.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new HttpError(404, 'NOT_FOUND', 'Family member not found');
}
