"use client";

import { ImagePlus } from "lucide-react";
import { useState } from "react";
import { BlockBuddy, GroupAvatar } from "@/components/group-avatar";
import { AVATAR_CATEGORIES, type AvatarPreset } from "@/lib/catalog/avatars";
import { cn } from "@/lib/cn";
import type { GroupAvatarChoice } from "@/lib/teacher-store";

const UPLOAD_SIZE_PX = 256;
const MAX_UPLOAD_MB = 10;

/** Shrinks an image to a small square JPEG so it fits in browser storage. */
const toSquareThumbnail = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = UPLOAD_SIZE_PX;
      canvas.height = UPLOAD_SIZE_PX;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Canvas is not available"));
        return;
      }
      context.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        UPLOAD_SIZE_PX,
        UPLOAD_SIZE_PX,
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Not an image"));
    };
    image.src = url;
  });

type AvatarPickerProps = {
  value: GroupAvatarChoice;
  onChange: (value: GroupAvatarChoice) => void;
};

export const AvatarPicker = ({ value, onChange }: AvatarPickerProps) => {
  const [upload, setUpload] = useState<string | null>(
    value.kind === "upload" ? value.dataUrl : null,
  );
  const [uploadError, setUploadError] = useState<string>();

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setUploadError(`Зображення завелике: до ${MAX_UPLOAD_MB} МБ`);
      return;
    }
    try {
      const dataUrl = await toSquareThumbnail(file);
      setUploadError(undefined);
      setUpload(dataUrl);
      onChange({ kind: "upload", dataUrl });
    } catch {
      setUploadError("Не вдалося відкрити файл. Спробуйте JPG або PNG.");
    }
  };

  return (
    <div className="grid grid-cols-[auto_1fr] gap-8">
      <div className="flex flex-col items-center gap-3">
        <GroupAvatar avatar={value} size="xl" />
        <p className="text-sm font-bold text-ink-muted">
          Так виглядатиме група
        </p>
      </div>

      <div className="flex flex-col gap-5">
        {AVATAR_CATEGORIES.map((category) => (
          <fieldset key={category.id}>
            <legend className="mb-2 text-sm font-bold text-ink">
              {category.title}
            </legend>
            <div className="flex flex-wrap gap-2">
              {category.presets.map((preset) => (
                <PresetOption
                  key={preset.id}
                  preset={preset}
                  checked={value.kind === "preset" && value.id === preset.id}
                  onSelect={() => onChange({ kind: "preset", id: preset.id })}
                />
              ))}
            </div>
          </fieldset>
        ))}

        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ink">
            Своє зображення
          </legend>
          <div className="flex flex-wrap items-center gap-3">
            {upload && (
              <label className="cursor-pointer rounded-[18px] border-2 border-transparent p-1 has-checked:border-brand-600 has-focus-visible:shadow-focus">
                <input
                  type="radio"
                  name="group-avatar"
                  checked={value.kind === "upload"}
                  onChange={() => onChange({ kind: "upload", dataUrl: upload })}
                  className="sr-only"
                />
                <span className="sr-only">Завантажене зображення</span>
                <GroupAvatar
                  avatar={{ kind: "upload", dataUrl: upload }}
                  size="md"
                />
              </label>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-dashed border-line-control px-4 py-2.5 font-bold text-ink transition-colors hover:bg-surface-muted has-focus-visible:shadow-focus">
              <ImagePlus
                aria-hidden="true"
                className="size-5 text-brand-600"
                strokeWidth={2.25}
              />
              {upload ? "Інше зображення" : "Завантажити"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => handleFile(event.target.files?.[0])}
                aria-describedby="avatar-upload-hint"
                className="sr-only"
              />
            </label>
          </div>
          <p id="avatar-upload-hint" className="mt-2 text-xs text-ink-muted">
            Малюнок чи логотип групи. Будь ласка, без фото дітей. Зображення
            стиснеться до 256×256.
          </p>
          {uploadError && (
            <p
              role="alert"
              className="mt-1 text-sm font-semibold text-ink-danger"
            >
              {uploadError}
            </p>
          )}
        </fieldset>
      </div>
    </div>
  );
};

type PresetOptionProps = {
  preset: AvatarPreset;
  checked: boolean;
  onSelect: () => void;
};

const PresetOption = ({ preset, checked, onSelect }: PresetOptionProps) => (
  <label
    title={preset.label}
    className={cn(
      "flex cursor-pointer flex-col items-center gap-1 rounded-[18px] border-2 p-1.5 transition-[transform,border-color] active:scale-[0.95]",
      checked
        ? "border-brand-600 bg-brand-50"
        : "border-transparent hover:border-line-strong",
      "has-focus-visible:shadow-focus",
    )}
  >
    <input
      type="radio"
      name="group-avatar"
      checked={checked}
      onChange={onSelect}
      className="sr-only"
    />
    <span
      className={cn(
        "flex size-14 items-center justify-center rounded-2xl",
        preset.tone,
      )}
      aria-hidden="true"
    >
      {preset.kind === "emoji" ? (
        <span className="text-3xl leading-none">{preset.emoji}</span>
      ) : (
        <BlockBuddy look={preset.look} className="size-11" />
      )}
    </span>
    <span className="text-[11px] font-bold text-ink-muted">{preset.label}</span>
  </label>
);
