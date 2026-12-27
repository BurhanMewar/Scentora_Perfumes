import { IMAGE_UPLOAD_MAX_MB, IMAGE_UPLOAD_TYPES } from "@/constants/apiConstants";
import { ApiStatusCodes } from "@/types/api";
import type { CloudinaryUploadResult, UploadSignature } from "@/types/models";
import apiService from "@/utils/apiService";

/**
 * Admin image uploads: the API signs the request (POST /cms/uploads/sign through /api/proxy), then the browser
 * posts the file straight to Cloudinary. XHR rather than fetch so upload progress can be reported.
 */

export class UploadError extends Error {
  constructor(
    message: string,
    readonly aborted = false,
  ) {
    super(message);
    this.name = "UploadError";
  }
}

const BYTES_PER_MB = 1024 * 1024;

/** Human message for a file the uploader won't send, or null when it is fine. */
export function checkImageFile(file: File): string | null {
  if (!IMAGE_UPLOAD_TYPES.includes(file.type)) return "Choose a JPG, PNG, WebP or AVIF image.";
  return checkSize(file, IMAGE_UPLOAD_MAX_MB * BYTES_PER_MB);
}

function checkSize(file: File, maxBytes: number) {
  if (file.size <= maxBytes) return null;
  return `That image is ${(file.size / BYTES_PER_MB).toFixed(1)} MB. The limit is ${Math.round(maxBytes / BYTES_PER_MB)} MB.`;
}

/** Re-checks the file against the limits the API signed (`max_file_bytes`, `allowed_formats`). */
export function checkAgainstSignature(file: File, signature: UploadSignature): string | null {
  const allowed = signature.allowed_formats.split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
  const fromType = file.type.replace(/^image\//, "").toLowerCase();
  const fromName = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? "";
  if (allowed.length && !allowed.includes(fromType) && !allowed.includes(fromName)) {
    return `This server accepts ${allowed.join(", ").toUpperCase()} images only.`;
  }
  return signature.max_file_bytes ? checkSize(file, signature.max_file_bytes) : null;
}

/** Asks the API for upload params; throws an UploadError with a readable message when it can't. */
export async function signImageUpload(): Promise<UploadSignature> {
  let response;
  try {
    response = await apiService.upload.sign();
  } catch {
    throw new UploadError("Couldn't reach the server. Check your connection and try again.");
  }
  if (response.success && response.data) return response.data;
  switch (response.statusCode) {
    case ApiStatusCodes.SERVICE_UNAVAILABLE:
      // The proxy also answers 503 when the API itself is down.
      if (/unreachable/i.test(response.message)) throw new UploadError(response.message);
      throw new UploadError("Uploads are turned off on the server. Paste an image URL instead.");
    case ApiStatusCodes.FORBIDDEN:
      throw new UploadError("You don't have permission to upload images.");
    case ApiStatusCodes.UNAUTHORIZED:
      throw new UploadError("Your session has expired. Sign in again to upload.");
    default:
      throw new UploadError(response.message || "Couldn't start the upload. Please try again.");
  }
}

/** Posts the file to Cloudinary with the signed params. `abort()` rejects the promise with `aborted = true`. */
export function postToCloudinary(file: File, signature: UploadSignature, onProgress: (percent: number) => void) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", signature.api_key);
    form.append("timestamp", String(signature.timestamp));
    form.append("folder", signature.folder);
    // Every value below is signed: send exactly what the API returned (a changed value gives 401 Invalid Signature).
    form.append("allowed_formats", signature.allowed_formats);
    form.append("signature", signature.signature);

    xhr.open("POST", signature.upload_url);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    xhr.onload = () => {
      const body = xhr.response as (Partial<CloudinaryUploadResult> & { error?: { message?: string } }) | null;
      if (xhr.status >= 200 && xhr.status < 300 && body?.secure_url) {
        onProgress(100);
        resolve(body as CloudinaryUploadResult);
      } else {
        reject(new UploadError(body?.error?.message ? `Cloudinary refused the image: ${body.error.message}` : `The upload failed (HTTP ${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new UploadError("The upload failed. Check your connection and try again."));
    xhr.ontimeout = () => reject(new UploadError("The upload timed out. Please try again."));
    xhr.onabort = () => reject(new UploadError("Upload cancelled.", true));
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}
