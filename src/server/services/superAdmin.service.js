import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { hashPassword } from './auth.service.js';

const ADMIN_SELECT = { id: true, name: true, email: true, state: true, createdAt: true };
const notFound = () => new HttpError(404, 'NOT_FOUND', 'State admin not found');

/** Farmers per state by approval status, and how many State Admins each state has. */
export async function getOverview() {
  const [farmers, admins] = await Promise.all([
    prisma.user.groupBy({ by: ['state', 'approvalStatus'], where: { role: 'FARMER', state: { not: null } }, _count: { _all: true } }),
    prisma.user.groupBy({ by: ['state'], where: { role: 'STATE_ADMIN', state: { not: null } }, _count: { _all: true } }),
  ]);

  const rows = new Map();
  const row = (state) => {
    if (!rows.has(state)) rows.set(state, { state, total: 0, pending: 0, approved: 0, rejected: 0, stateAdmins: 0 });
    return rows.get(state);
  };
  for (const g of farmers) {
    const r = row(g.state);
    const n = g._count._all;
    r.total += n;
    r[g.approvalStatus.toLowerCase()] += n;
  }
  for (const a of admins) row(a.state).stateAdmins += a._count._all;

  const states = [...rows.values()].sort((a, b) => a.state.localeCompare(b.state));
  const totals = states.reduce(
    (t, r) => ({ total: t.total + r.total, pending: t.pending + r.pending, approved: t.approved + r.approved, rejected: t.rejected + r.rejected }),
    { total: 0, pending: 0, approved: 0, rejected: 0 },
  );
  return { states, totals };
}

export async function listStateAdmins() {
  const items = await prisma.user.findMany({ where: { role: 'STATE_ADMIN' }, select: ADMIN_SELECT, orderBy: [{ state: 'asc' }, { name: 'asc' }] });
  return { items };
}

export async function createStateAdmin({ name, email, state, password }) {
  try {
    return await prisma.user.create({
      data: { name, email, state, role: 'STATE_ADMIN', approvalStatus: 'APPROVED', authProvider: 'LOCAL', passwordHash: await hashPassword(password) },
      select: ADMIN_SELECT,
    });
  } catch (err) {
    if (err?.code === 'P2002') throw new HttpError(409, 'ALREADY_REGISTERED', 'An account with this email already exists');
    throw err;
  }
}

/** Only STATE_ADMIN accounts can be changed here. tokenVersion goes up, so the admin is signed out everywhere. */
export async function resetStateAdminPassword(id, newPassword) {
  const result = await prisma.user.updateMany({
    where: { id, role: 'STATE_ADMIN' },
    data: { passwordHash: await hashPassword(newPassword), tokenVersion: { increment: 1 } },
  });
  if (result.count === 0) throw notFound();
}

export async function removeStateAdmin(id) {
  const result = await prisma.user.deleteMany({ where: { id, role: 'STATE_ADMIN' } });
  if (result.count === 0) throw notFound();
}
