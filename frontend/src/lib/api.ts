import type { UploadedImage } from "@/types/api";

export class ApiError extends Error {
  public readonly status: number;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`/api/v1${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors
    );
  }

  return payload as T;
}

export type UploadFolder =
  | "destinations"
  | "packages"
  | "itineraries"
  | "testimonials"
  | "branding"
  | "general";

export function uploadAdminImageWithProgress(
  file: File,
  folder: UploadFolder,
  onProgress?: (percent: number) => void
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("folder", folder);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/v1/admin/uploads");
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(
          100,
          Math.max(0, Math.round((event.loaded / event.total) * 100))
        );
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let payload: {
        status?: string;
        image?: UploadedImage;
        message?: string;
        errors?: Record<string, string[]>;
      } = {};

      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        payload = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.image) {
        onProgress?.(100);
        resolve(payload.image);
        return;
      }

      reject(
        new ApiError(
          payload.message || `Upload failed with status ${xhr.status}`,
          xhr.status || 500,
          payload.errors
        )
      );
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          "Network error while uploading image. Please check your connection and retry.",
          0
        )
      );
    };

    xhr.onabort = () => {
      reject(new ApiError("Image upload was cancelled.", 0));
    };

    xhr.send(formData);
  });
}

export async function uploadAdminImage(
  file: File,
  folder: UploadFolder
): Promise<UploadedImage> {
  return uploadAdminImageWithProgress(file, folder);
}

export async function deleteAdminImage(publicId: string): Promise<void> {
  await apiRequest<{ status: "ok"; result: string }>("/admin/uploads", {
    method: "DELETE",
    body: JSON.stringify({ publicId }),
  });
}
