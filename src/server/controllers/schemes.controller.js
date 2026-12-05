import { ok } from "../utils/response.js";
import { SCHEME_CATEGORIES } from "../../shared/schemes.js";

export const list = (req, res) => ok(res, { categories: SCHEME_CATEGORIES });
