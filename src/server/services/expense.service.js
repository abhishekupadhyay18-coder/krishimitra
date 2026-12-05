import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { dateRange } from '../utils/dateRange.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../shared/farmConstants.js';

function toDTO(e) {
  return {
    id: e.id,
    type: e.type,
    category: e.category,
    amount: Number(e.amount),
    description: e.description,
    date: e.date.toISOString().slice(0, 10),
    isDemo: e.isDemo,
    createdAt: e.createdAt,
  };
}

function assertCategory(type, category) {
  const allowed = type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!allowed.includes(category)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Select a valid category', { fields: { category: 'v.category' } });
  }
}

/** Every query is scoped by userId. Totals are summed in the database from the stored amounts. */
export async function listExpenses(userId, filters) {
  const range = dateRange(filters);
  const [items, sums] = await Promise.all([
    prisma.expense.findMany({
      where: { userId, ...range, ...(filters.type ? { type: filters.type } : {}) },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: filters.limit ?? 200,
    }),
    prisma.expense.groupBy({ by: ['type'], where: { userId, ...range }, _sum: { amount: true }, _count: { _all: true } }),
  ]);

  const zero = new Prisma.Decimal(0);
  const sumOf = (type) => sums.find((s) => s.type === type)?._sum.amount ?? zero;
  const income = sumOf('INCOME');
  const expenses = sumOf('EXPENSE');
  return {
    items: items.map(toDTO),
    summary: {
      income: income.toNumber(),
      expenses: expenses.toNumber(),
      net: income.minus(expenses).toNumber(),
      entryCount: sums.reduce((n, s) => n + s._count._all, 0),
    },
  };
}

export async function createExpense(userId, input) {
  assertCategory(input.type, input.category);
  const created = await prisma.expense.create({
    data: {
      userId,
      type: input.type,
      category: input.category,
      amount: input.amount,
      description: input.description || null,
      date: input.date,
    },
  });
  return toDTO(created);
}

export async function updateExpense(userId, id, input) {
  const existing = await prisma.expense.findFirst({ where: { id, userId } });
  if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Entry not found');
  assertCategory(input.type ?? existing.type, input.category ?? existing.category);

  const data = { ...input };
  if (data.description !== undefined) data.description = data.description || null;
  await prisma.expense.updateMany({ where: { id, userId }, data });

  const updated = await prisma.expense.findFirst({ where: { id, userId } });
  if (!updated) throw new HttpError(404, 'NOT_FOUND', 'Entry not found');
  return toDTO(updated);
}

export async function deleteExpense(userId, id) {
  const result = await prisma.expense.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new HttpError(404, 'NOT_FOUND', 'Entry not found');
}
