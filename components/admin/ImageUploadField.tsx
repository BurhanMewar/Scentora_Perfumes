"use client";

import { ImageUp, Link2, Loader2, X } from "lucide-react";
import { type DragEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { IMAGE_UPLOAD_MAX_MB, IMAGE_UPLOAD_TYPES } from "@/constants/apiConstants";
import { UploadError, checkAgainstSignature, checkImageFile, postToCloudinary, signImageUpload } from "@/utils/cloudinaryUpload";
import { ImagePreview, inputClass, isImageUrl, labelClass } from "./form";
import { useAdminT } from "./i18n";

export interface UploadedImage {
  url: string;
  /** Cloudinary public_id of a fresh upload (null when the URL was typed or removed). */
  publicId: string | null;
}

type Props = {
  label?: string;
  value: string;
  /** Called with the new URL: the uploaded `secure_url`, a pasted URL, or "" after Remove. */
  onChange: (value: string, image: UploadedImage) => void;
  hint?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  /** Extra invalid state from the parent form (the URL format is checked here too). */
  invalid?: boolean;
  placeholder?: string;
  /** "compact" fits inside list rows (product images); "default" is the full drop zone. */
  variant?: "default" | "compact";
  /** Hide the pasted-URL input (e.g. a gallery "add image" slot that only uploads). */
  allowUrl?: boolean;
  className?: string;
};

type Upload = { status: "idle" } | { status: "signing"; preview: string } | { status: "uploading"; preview: string; progress: number };

const ACCEPT = IMAGE_UPLOAD_TYPES.join(",");

/**
 * Admin image input: drag-and-drop or choose a file (signed upload straight to Cloudinary, with progress),
 * or paste an image URL / site path. Stores the resulting URL through `onChange`.
 */
export default function ImageUploadField({
  label,
  value,
  onChange,
  hint,
  required,
  disabled,
  invalid,
  placeholder,
  variant = "default",
  allowUrl = true,
  className = "",
}: Props) {
  const t = useAdminT();
  const limitText = t("image_upload.limit", "JPG, PNG, WebP or AVIF · up to {mb} MB", { mb: IMAGE_UPLOAD_MAX_MB });
  const urlPlaceholder = placeholder ?? t("image_upload.url_placeholder", "/images/… or https://…");
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  /** The in-flight upload (abort + preview object URL); only touched in handlers and the unmount cleanup. */
  const live = useRef<{ abort: (() => void) | null; preview: string | null }>({ abort: null, preview: null });
  const [upload, setUpload] = useState<Upload>({ status: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  /** Latest onChange, so an upload that finishes after a re-render reports to the current form state. */
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const current = live.current;
    return () => {
      current.abort?.();
      if (current.preview) URL.revokeObjectURL(current.preview);
    };
  }, []);

  const busy = upload.status !== "idle";
  const compact = variant === "compact";
  const urlInvalid = invalid || (value.trim() !== "" && !isImageUrl(value));

  function release() {
    live.current.abort = null;
    if (live.current.preview) URL.revokeObjectURL(live.current.preview);
    live.current.preview = null;
  }

  async function start(file: File) {
    if (disabled) return;
    const problem = checkImageFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    live.current.abort?.();
    release();
    setError(null);
    const preview = URL.createObjectURL(file);
    live.current.preview = preview;
    setUpload({ status: "signing", preview });

    let cancelled = false;
    live.current.abort = () => {
      cancelled = true;
    };
    try {
      const signature = await signImageUpload();
      if (cancelled) throw new UploadError("Upload cancelled.", true);
      const refused = checkAgainstSignature(file, signature);
      if (refused) throw new UploadError(refused);
      const request = postToCloudinary(file, signature, (progress) => setUpload({ status: "uploading", preview, progress }));
      live.current.abort = request.abort;
      setUpload({ status: "uploading", preview, progress: 0 });
      const result = await request.promise;
      latestOnChange.current(result.secure_url, { url: result.secure_url, publicId: result.public_id });
    } catch (err) {
      const aborted = err instanceof UploadError && err.aborted;
      if (!aborted) setError(err instanceof Error ? err.message : t("image_upload.failed", "The upload failed. Please try again."));
    } finally {
      if (live.current.preview === preview) {
        release();
        setUpload({ status: "idle" });
      }
    }
  }

  function cancel() {
    live.current.abort?.();
    release();
    setUpload({ status: "idle" });
  }

  function choose(files: FileList | null) {
    const file = files?.[0];
    if (fileInput.current) fileInput.current.value = "";
    if (file) void start(file);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) choose(event.dataTransfer.files);
  }

  function onDragOver(event: DragEvent) {
    if (disabled || !Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    if (!dragging) setDragging(true);
  }

  const previewSize = compact ? "h-20 w-16" : "h-24 w-24";
  const preview =
    upload.status !== "idle" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={upload.preview} alt="" className={`shrink-0 rounded-lg border border-[#ECE4D4] object-cover opacity-70 ${previewSize}`} />
    ) : (
      <ImagePreview src={value.trim()} className={previewSize} />
    );

  return (
    <div className={`text-sm ${className}`}>
      {label ? (
        <label className={labelClass} htmlFor={allowUrl ? `${id}-url` : `${id}-file`}>
          {label}
          {required ? <span className="text-[#A3271B]"> *</span> : null}
        </label>
      ) : null}

      <div
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-dragging={dragging || undefined}
        className={`flex items-center gap-4 rounded-2xl border border-dashed p-3 transition ${
          dragging ? "border-[#B08D57] bg-[#F6EEDD]/80" : "border-[#E2D6BF] bg-white/60"
        } ${disabled ? "opacity-60" : ""}`}
      >
        {preview}
        <div className="min-w-0 flex-1">
          {upload.status === "idle" ? (
            <>
              <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-[#2A2620]">
                <ImageUp size={15} strokeWidth={1.6} className="text-[#8A6A35]" aria-hidden="true" />
                {compact ? null : <span>{t("image_upload.drop_or", "Drop an image here or")}</span>}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => fileInput.current?.click()}
                  className="font-medium text-[#8A6A35] underline decoration-[#D9C08A] underline-offset-4 hover:text-[#0B0B0B] disabled:cursor-not-allowed"
                >
                  {compact ? (value ? t("image_upload.replace", "Replace image") : t("image_upload.upload", "Upload image")) : t("image_upload.choose_file", "choose a file")}
                </button>
              </p>
              <p className="mt-1 text-xs text-[#8F8676]">{compact ? t("image_upload.or_drop", "or drop a file · {limit}", { limit: limitText }) : limitText}</p>
            </>
          ) : (
            <div role="status" aria-live="polite">
              <p className="flex items-center gap-2 text-[13px] text-[#2A2620]">
                <Loader2 size={14} className="animate-spin text-[#8A6A35]" aria-hidden="true" />
                {upload.status === "signing" ? t("image_upload.preparing", "Preparing upload…") : t("image_upload.uploading", "Uploading… {progress}%", { progress: upload.progress })}
              </p>
              <div
                role="progressbar"
                aria-label={t("image_upload.progress", "Upload progress")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={upload.status === "uploading" ? upload.progress : 0}
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EFE5D2]"
              >
                <span
                  className="block h-full rounded-full bg-gradient-to-r rtl:bg-gradient-to-l from-[#E8B64A] to-[#B08D57] transition-[width] duration-200"
                  style={{ width: `${upload.status === "uploading" ? upload.progress : 4}%` }}
                />
              </div>
            </div>
          )}
          <input
            ref={fileInput}
            id={`${id}-file`}
            type="file"
            accept={ACCEPT}
            disabled={disabled || busy}
            onChange={(e) => choose(e.target.files)}
            className="sr-only"
            tabIndex={-1}
            aria-label={label ? t("image_upload.choose_file_for", "{label}: choose file", { label }) : t("image_upload.choose_image_file", "Choose image file")}
          />
        </div>
        {busy ? (
          <button type="button" onClick={cancel} className="min-h-9 shrink-0 rounded-lg px-2 text-xs text-[#5E5A52] hover:bg-[#F3EDE1] hover:text-[#0B0B0B]">
            {t("common.cancel", "Cancel")}
          </button>
        ) : value && !disabled ? (
          <button
            type="button"
            onClick={() => onChange("", { url: "", publicId: null })}
            aria-label={label ? t("common.remove_item", "Remove {name}", { name: label }) : t("image_upload.remove", "Remove image")}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#A3271B] hover:bg-[#FDF3F2]"
          >
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {allowUrl ? (
        <div className="relative mt-2">
          <Link2 size={14} strokeWidth={1.6} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#8F8676]" aria-hidden="true" />
          <input
            id={`${id}-url`}
            value={value}
            disabled={disabled || busy}
            required={required}
            onChange={(e) => {
              setError(null);
              onChange(e.target.value, { url: e.target.value, publicId: null });
            }}
            placeholder={t("image_upload.paste_url", "Or paste a URL: {example}", { example: urlPlaceholder })}
            aria-invalid={urlInvalid || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`${inputClass} ps-8 ${urlInvalid ? "border-[#D9534F]" : ""}`}
          />
        </div>
      ) : null}

      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 rounded-lg border border-[#F2C9C4] bg-[#FDF3F2] px-3 py-2 text-xs text-[#A3271B]">
          {error}
        </p>
      ) : null}
      {hint ? <p className="mt-1 text-xs text-[#8F8676]">{hint}</p> : null}
    </div>
  );
}
