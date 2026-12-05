import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { sniffImageType } from '../utils/imageType.js';
import { chatWithAssistant } from '../services/aiChat.service.js';
import { scanCrop } from '../services/cropScan.service.js';

export const chat = asyncHandler(async (req, res) => ok(res, await chatWithAssistant(req.user.id, req.body)));

export const cropScan = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new HttpError(400, 'VALIDATION_ERROR', 'Please choose a photo', { fields: { image: 'v.photo' } });
  const mimeType = sniffImageType(file.buffer);
  if (!mimeType) throw new HttpError(400, 'UNSUPPORTED_IMAGE', 'Please upload a JPG, PNG or WebP photo.');
  return ok(res, await scanCrop(req.user.id, { buffer: file.buffer, mimeType }, req.body));
});
