import type { UploadApiResponse } from "cloudinary";
import {
  getCloudinaryClient,
  isCloudinaryConfigured,
} from "../../config/cloudinary";
import { env } from "../../config/env";
import { AppError } from "../../middleware/error.middleware";

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export async function uploadImageToCloudinary(
  file: Express.Multer.File,
  subfolder: "destinations" | "packages" | "general"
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
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, uploadResult) => {
        if (error || !uploadResult) {
          reject(
            error ?? new AppError("Cloudinary upload failed unexpectedly", 502)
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

  const cloudinary = getCloudinaryClient();
  const response = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });

  return {
    result: response.result ?? "unknown",
  };
}
