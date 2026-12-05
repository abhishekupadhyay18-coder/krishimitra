import { z } from 'zod';
import { LANGUAGE_CODES } from '../../shared/i18n/languages.js';

const emptyToUndefined = (v) => (v === '' ? undefined : v);
const language = z.enum(LANGUAGE_CODES);

// One message shape everywhere: { role, content }.
export const chatSchema = z
  .object({
    messages: z
      .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(2000) }).strict())
      .min(1)
      .max(8),
    language: language.optional(),
  })
  .strict()
  .refine((b) => b.messages[b.messages.length - 1].role === 'user', {
    message: 'The last message must be from the user',
    path: ['messages'],
  });

// Text fields that accompany the crop photo (multipart form).
export const scanFieldsSchema = z.object({
  cropName: z.preprocess(emptyToUndefined, z.string().trim().max(50).optional()),
  language: z.preprocess(emptyToUndefined, language.optional()),
});

const text = (max) => z.string().trim().max(max);
const list = z.array(text(300)).max(8).default([]);

/** The ONLY shape of a crop-scan result that is allowed to reach the farmer. */
export const cropScanResultSchema = z.object({
  isCropImage: z.boolean(),
  crop: text(100).nullable().optional(),
  possibleIssue: text(300).nullable().optional(),
  symptoms: list,
  observations: list,
  confidence: z.enum(['low', 'medium', 'high']),
  recommendedNextSteps: list,
  warningSigns: list,
});
