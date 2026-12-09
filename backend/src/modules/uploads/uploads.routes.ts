import { Router } from "express";
import { uploadSingleImage } from "../../middleware/upload.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import {
  deleteImageHandler,
  uploadImageHandler,
} from "./uploads.controller";
import {
  deleteImageBodySchema,
  uploadImageBodySchema,
} from "./uploads.schema";

export const adminUploadsRouter = Router();

adminUploadsRouter.post(
  "/",
  uploadSingleImage,
  validateRequest({ body: uploadImageBodySchema }),
  uploadImageHandler
);

adminUploadsRouter.delete(
  "/",
  validateRequest({ body: deleteImageBodySchema }),
  deleteImageHandler
);
