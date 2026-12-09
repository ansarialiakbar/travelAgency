import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../middleware/error.middleware";
import type { DeleteImageBody, UploadImageBody } from "./uploads.schema";
import {
  deleteImageFromCloudinary,
  uploadImageToCloudinary,
} from "./uploads.service";

export async function uploadImageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(
        'Image file is required under multipart field name "image".',
        400
      );
    }

    const { folder } = req.body as UploadImageBody;
    const image = await uploadImageToCloudinary(req.file, folder);

    res.status(201).json({
      status: "ok",
      image,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteImageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { publicId } = req.body as DeleteImageBody;
    const outcome = await deleteImageFromCloudinary(publicId);

    res.status(200).json({
      status: "ok",
      ...outcome,
    });
  } catch (err) {
    next(err);
  }
}
