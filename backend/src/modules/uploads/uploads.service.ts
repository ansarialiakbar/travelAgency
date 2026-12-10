import type { UploadApiResponse } from "cloudinary";
import {
  getCloudinaryClient,
  isCloudinaryConfigured,
} from "../../config/cloudinary";
import { env } from "../../config/env";
import { AppError } from "../../middleware/error.middleware";
import type { UploadFolder } from "./uploads.schema";

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

function toCloudinaryAppError(err: unknown, fallbackMessage: string): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (typeof err === "object" && err !== null) {
    const maybeErr = err as { message?: string; http_code?: number };
    const statusCode =
      typeof maybeErr.http_code === "number" && maybeErr.http_code >= 400
        ? maybeErr.http_code
        : 502;
    const message = maybeErr.message
      ? `Cloudinary error: ${maybeErr.message}`
      : fallbackMessage;
    return new AppError(message, statusCode);
  }

  return new AppError(fallbackMessage, 502);
}

export async function uploadImageToCloudinary(
  file: Express.Multer.File,
  subfolder: UploadFolder
): Promise<UploadedImageResult> {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Cloudinary credentials are not configured on the server.",
      503
    );
  }

  const cloudinary = getCloudinaryClient();
  const targetFolder = `${env.CLOUDINARY_FOLDER}/${subfolder}`;

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: targetFolder,
        resource_type: "image",
      },
      (error, uploadResult) => {
        if (error || !uploadResult) {
          reject(
            toCloudinaryAppError(error, "Cloudinary upload failed unexpectedly")
          );
          return;
        }
        resolve(uploadResult);
      }
    );

    stream.end(file.buffer);
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
    bytes: result.bytes,
  };
}

export async function deleteImageFromCloudinary(
  publicId: string
): Promise<{ result: string }> {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Cloudinary credentials are not configured on the server.",
      503
    );
  }

  const allowedPrefix = `${env.CLOUDINARY_FOLDER}/`;
  if (!publicId.startsWith(allowedPrefix)) {
    throw new AppError(
      `Invalid publicId: must belong to the ${env.CLOUDINARY_FOLDER} folder.`,
      400
    );
  }

  try {
    const cloudinary = getCloudinaryClient();
    const response = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    });

    return {
      result: response.result ?? "unknown",
    };
  } catch (err) {
    throw toCloudinaryAppError(err, "Cloudinary delete failed unexpectedly");
  }
}

/**
 * Best-effort cleanup of a previously stored Cloudinary image when a record
 * replaces its image or is permanently deleted. Never throws into caller DB flows.
 */
export async function safeCleanupCloudinaryImage(
  publicId: string | null | undefined
): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) {
    return;
  }

  const allowedPrefix = `${env.CLOUDINARY_FOLDER}/`;
  if (!publicId.startsWith(allowedPrefix)) {
    return;
  }

  try {
    await deleteImageFromCloudinary(publicId);
  } catch (err) {
    console.warn(
      `[Cloudinary] Non-fatal cleanup warning for ${publicId}:`,
      err instanceof Error ? err.message : err
    );
  }
}
