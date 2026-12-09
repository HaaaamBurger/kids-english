"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { loadPhoto } from "@/lib/photo-store";

type HomeworkPhotoProps = { photoId: string; alt: string; className?: string };

/** One photo of written homework, read from this browser's photo storage. */
export const HomeworkPhoto = ({
  photoId,
  alt,
  className,
}: HomeworkPhotoProps) => {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    loadPhoto(photoId)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setMissing(true);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setMissing(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  if (missing) {
    return (
      <span
        className={cn(
          "flex items-center justify-center bg-surface-muted p-2 text-center text-xs text-ink-muted",
          className,
        )}
      >
        Фото є лише на пристрої, з якого його надіслали
      </span>
    );
  }
  if (!url)
    return (
      <span
        aria-hidden="true"
        className={cn("animate-pulse bg-surface-muted", className)}
      />
    );
  // eslint-disable-next-line @next/next/no-img-element -- a local blob URL, next/image can't optimise it
  return <img src={url} alt={alt} className={cn("object-cover", className)} />;
};
