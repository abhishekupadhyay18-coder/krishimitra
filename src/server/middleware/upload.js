import multer from "multer";
import { HttpError } from "../utils/httpError.js";

// Memory storage: the photo is never written to disk or stored by KrishiMitra.
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5, fieldSize: 1024 },
}).single("image");

export function handleUpload(req, res, next) {
  uploadImage(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new HttpError(
            413,
            "IMAGE_TOO_LARGE",
            "Image is too large. Please use a photo under 5 MB.",
          ),
        );
      }
      return next(new HttpError(400, "VALIDATION_ERROR", "Invalid upload"));
    }
    return next(err);
  });
}
