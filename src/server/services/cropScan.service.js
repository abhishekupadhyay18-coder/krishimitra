import { env } from '../config/env.js';
import { generate, AI_UNAVAILABLE_MESSAGE } from '../lib/gemini.js';
import { getPreferredLanguage } from './aiContext.service.js';
import { cropScanResultSchema } from '../validators/ai.schemas.js';
import { parseJsonLoose, clipStrings } from '../utils/aiOutput.js';
import { containsDosage } from '../utils/dosage.js';
import { HttpError } from '../utils/httpError.js';
import { languageInfo } from '../../shared/i18n/languages.js';

const SYSTEM = `You help Indian farmers by looking at photos of crops and plants.
You are an AI, not a plant doctor. You describe what is visible and what the problem POSSIBLY is. You never state a confirmed disease.
You never name chemical products and never give doses, mixing ratios or quantities.
Respond with JSON only.`;

function prompt({ language, cropName }) {
  return `Look at the attached photo.${cropName ? ` The farmer says the crop is: ${cropName}.` : ''}

Return ONLY a JSON object with exactly these keys:
{
  "isCropImage": boolean,
  "crop": string or null,
  "possibleIssue": string or null,
  "symptoms": string[],
  "observations": string[],
  "confidence": "low" | "medium" | "high",
  "recommendedNextSteps": string[],
  "warningSigns": string[]
}

Rules:
- If the photo is not a plant or crop, set isCropImage to false, confidence "low", and leave the other fields null or empty.
- possibleIssue is only a possibility. If you cannot tell, use null and confidence "low".
- confidence means how clearly the photo shows identifiable symptoms. It is not a measured accuracy.
- recommendedNextSteps: practical, non-chemical steps first (for example separating affected plants, checking water and drainage, taking clearer photos), and advise showing the plant to the local agriculture officer or KVK.
- warningSigns: signs that mean the farmer should get expert help quickly.
- At most 5 items per list, each under 200 characters.
- Write all text values in ${languageInfo(language).aiName}. Keep the JSON keys in English.`;
}

const badResponse = () => new HttpError(502, 'AI_BAD_RESPONSE', AI_UNAVAILABLE_MESSAGE);

const NOT_A_CROP = {
  isCropImage: false,
  crop: null,
  possibleIssue: null,
  symptoms: [],
  observations: [],
  confidence: 'low',
  recommendedNextSteps: [],
  warningSigns: [],
};

export async function scanCrop(userId, image, fields) {
  const language = fields.language ?? (await getPreferredLanguage(userId));

  const text = await generate({
    systemInstruction: SYSTEM,
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType: image.mimeType, data: image.buffer.toString('base64') } },
          { text: prompt({ language, cropName: fields.cropName }) },
        ],
      },
    ],
    json: true,
    temperature: 0.2,
  });

  let parsed;
  try {
    parsed = parseJsonLoose(text);
  } catch {
    throw badResponse();
  }
  const checked = cropScanResultSchema.safeParse(clipStrings(parsed));
  if (!checked.success) throw badResponse();

  const data = checked.data;
  let result = NOT_A_CROP;
  let dosageRemoved = false;

  if (data.isCropImage) {
    // Drop any step that reads like a dose or quantity: this app must not act as a chemical prescription.
    const safe = (items) => items.filter((s) => !containsDosage(s));
    const steps = safe(data.recommendedNextSteps);
    const warnings = safe(data.warningSigns);
    dosageRemoved = steps.length !== data.recommendedNextSteps.length || warnings.length !== data.warningSigns.length;
    result = {
      ...data,
      crop: data.crop ?? null,
      possibleIssue: data.possibleIssue && !containsDosage(data.possibleIssue) ? data.possibleIssue : null,
      recommendedNextSteps: steps,
      warningSigns: warnings,
    };
  }

  return { result, dosageRemoved, generatedByAI: true, model: env.GEMINI_MODEL };
}
