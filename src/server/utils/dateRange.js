/** Builds a Prisma `date` filter from optional from/to Date values. */
export function dateRange({ from, to }) {
  if (!from && !to) return {};
  return {
    date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) },
  };
}
