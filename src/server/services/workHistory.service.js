import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { dateRange } from '../utils/dateRange.js';

function toDTO(w) {
  return {
    id: w.id,
    date: w.date.toISOString().slice(0, 10),
    workType: w.workType,
    description: w.description,
    notes: w.notes,
    addedBy: w.addedBy,
    isDemo: w.isDemo,
    createdAt: w.createdAt,
  };
}

export async function listWork(userId, { from, to, workType, limit }) {
  const items = await prisma.workHistory.findMany({
    where: { userId, ...dateRange({ from, to }), ...(workType ? { workType } : {}) },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: limit ?? 200,
  });
  return { items: items.map(toDTO) };
}

/** `addedBy` is set (for example "Ramesh (Son)") when a family member with ADD_WORK adds the entry. */
export async function createWork(userId, input, addedBy = null) {
  const created = await prisma.workHistory.create({
    data: {
      userId,
      date: input.date,
      workType: input.workType,
      description: input.description,
      notes: input.notes || null,
      addedBy,
    },
  });
  return toDTO(created);
}

export async function updateWork(userId, id, input) {
  const data = { ...input };
  if (data.notes !== undefined) data.notes = data.notes || null;
  const result = await prisma.workHistory.updateMany({ where: { id, userId }, data });
  if (result.count === 0) throw new HttpError(404, 'NOT_FOUND', 'Entry not found');
  const updated = await prisma.workHistory.findFirst({ where: { id, userId } });
  if (!updated) throw new HttpError(404, 'NOT_FOUND', 'Entry not found');
  return toDTO(updated);
}

export async function deleteWork(userId, id) {
  const result = await prisma.workHistory.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new HttpError(404, 'NOT_FOUND', 'Entry not found');
}
