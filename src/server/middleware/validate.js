import { fail } from '../utils/response.js';

const KEY_RE = /^v\./;

/**
 * Field errors are sent to the client as translation KEYS ("v.mobile"). The validators write the keys as their
 * messages; anything else (Zod's built-in English text) becomes a generic key. The client translates them.
 */
export function fieldMessage(issue) {
  if (KEY_RE.test(issue.message)) return issue.message;
  if (issue.code === 'invalid_type' && issue.received === 'undefined') return 'v.required';
  return 'v.invalid';
}

/** Validates req.body with a Zod schema and replaces it with the parsed (trimmed/typed) value. */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_';
      if (!fields[key]) fields[key] = fieldMessage(issue);
    }
    return fail(res, 400, 'VALIDATION_ERROR', 'Please check the highlighted fields', { fields });
  }
  req.body = result.data;
  return next();
};
