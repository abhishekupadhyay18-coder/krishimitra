import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../services/expense.service.js";

export const list = asyncHandler(async (req, res) =>
  ok(res, await listExpenses(req.user.id, req.query)),
);
export const create = asyncHandler(async (req, res) =>
  ok(res, { item: await createExpense(req.user.id, req.body) }, 201),
);
export const update = asyncHandler(async (req, res) =>
  ok(res, { item: await updateExpense(req.user.id, req.params.id, req.body) }),
);
export const remove = asyncHandler(async (req, res) => {
  await deleteExpense(req.user.id, req.params.id);
  return ok(res, { deleted: true });
});
