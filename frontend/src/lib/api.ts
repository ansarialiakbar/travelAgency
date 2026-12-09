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

export async function uploadAdminImage(
  file: File,
  folder: "destinations" | "packages" | "general"
): Promise<UploadedImage> {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", folder);

  const response = await apiRequest<{ status: "ok"; image: UploadedImage }>(
    "/admin/uploads",
    {
      method: "POST",
      body: formData,
    }
  );

  return response.image;
}

export async function deleteAdminImage(publicId: string): Promise<void> {
  await apiRequest<{ status: "ok"; result: string }>("/admin/uploads", {
    method: "DELETE",
    body: JSON.stringify({ publicId }),
  });
}
