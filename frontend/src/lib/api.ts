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

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let cachedCsrfToken: string | null = null;

export function clearCachedCsrfToken(): void {
  cachedCsrfToken = null;
}

async function getCsrfToken(): Promise<string | null> {
  if (cachedCsrfToken) return cachedCsrfToken;
  try {
    const res = await fetch("/api/v1/auth/csrf-token", {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as { csrfToken?: string };
    if (data.csrfToken) {
      cachedCsrfToken = data.csrfToken;
      return cachedCsrfToken;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (path === "/auth/login" || path === "/auth/logout") {
    clearCachedCsrfToken();
  }

  const needsCsrf =
    STATE_CHANGING_METHODS.has(method) &&
    (path.startsWith("/admin") || path === "/auth/change-password");

  if (needsCsrf && !headers.has("X-CSRF-Token")) {
    const token = await getCsrfToken();
    if (token) {
      headers.set("X-CSRF-Token", token);
    }
  }

  const response = await fetch(`/api/v1${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 403) {
    clearCachedCsrfToken();
  }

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
    void (async () => {
      const token = await getCsrfToken();
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", folder);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/v1/admin/uploads");
      xhr.withCredentials = true;
      if (token) {
        xhr.setRequestHeader("X-CSRF-Token", token);
      }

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
        if (xhr.status === 403) {
          clearCachedCsrfToken();
        }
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
    })();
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
