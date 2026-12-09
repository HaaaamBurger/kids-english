"use client";

import { Globe, Play, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publishVideo, unpublishVideo, videoSource } from "@/lib/shared-base";
import { saveVideo, useTeacherState } from "@/lib/teacher-store";
import { youtubeIdOf } from "@/lib/video-quiz";
import { isVideoFile, youtubeThumbnail, type FoundVideo } from "@/lib/videos";
import { WORKSHEET_SECTIONS } from "@/lib/worksheets";

/** A video in the search: watch it; her own one she can share or take back. */
export const VideoCard = ({
  video,
  onMessage,
}: {
  video: FoundVideo;
  onMessage: (message: string) => void;
}) => {
  const { videos } = useTeacherState();
  const [busy, setBusy] = useState(false);
  const thumbnail = youtubeThumbnail(video.url);
  const own = videos.find((item) => item.id === video.id);

  const share = async (publish: boolean) => {
    if (!own) return;
    setBusy(true);
    try {
      if (publish) await publishVideo(own);
      else await unpublishVideo(own.id);
      saveVideo({
        ...own,
        publishedAt: publish ? new Date().toISOString() : undefined,
      });
      onMessage(publish ? "Відео опубліковано" : "Відео прибрано з бази");
    } catch {
      onMessage("Не вдалося. Спробуйте пізніше");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex flex-col overflow-hidden rounded-card border-2 border-line bg-surface-card">
      <WatchButton video={video}>
        <div className="relative aspect-[4/3] overflow-hidden border-b-2 border-line bg-brand-50">
          {thumbnail && (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube's own preview picture
            <img src={thumbnail} alt="" className="size-full object-cover" />
          )}
          <span className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition-transform group-hover:scale-105">
            <Play aria-hidden="true" className="ml-1 size-7" fill="currentColor" />
          </span>
        </div>
        <div className="px-4 pt-3 text-left">
          <p className="font-display text-lg leading-tight font-bold text-ink group-hover:underline">
            {video.title}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {[
              "Відео",
              video.section && WORKSHEET_SECTIONS[video.section],
              video.level,
              video.topic,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </WatchButton>
      <div className="mt-auto flex min-h-16 items-center gap-2 p-3">
        {own &&
          (own.publishedAt ? (
            <>
              <Badge tone="success">У спільній базі</Badge>
              <button
                type="button"
                onClick={() => share(false)}
                disabled={busy}
                className="ml-auto rounded-full px-3 py-1.5 text-sm font-bold text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
              >
                Прибрати<span className="sr-only">: {video.title}</span>
              </button>
            </>
          ) : (
            <Button
              variant="secondary"
              onClick={() => share(true)}
              disabled={busy}
              className="flex-1 px-2 py-2 text-sm whitespace-nowrap"
            >
              <Globe aria-hidden="true" className="size-4" />
              Опублікувати<span className="sr-only">: {video.title}</span>
            </Button>
          ))}
      </div>
    </li>
  );
};

/** The card's picture and title open a player: YouTube, a file, or the link in a new tab. */
const WatchButton = ({
  video,
  children,
}: {
  video: FoundVideo;
  children: ReactNode;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const youtubeId = video.url ? youtubeIdOf(video.url) : null;
  const isPage = Boolean(video.url && !youtubeId && !isVideoFile(video.url));
  const { url, fileId } = video;

  useEffect(() => {
    if (!open || youtubeId || isPage) return;
    let address: string | null = null;
    void videoSource({ url, fileId }).then((found) => {
      address = found;
      setSrc(found);
    });
    return () => {
      if (address?.startsWith("blob:")) URL.revokeObjectURL(address);
    };
  }, [open, youtubeId, isPage, url, fileId]);

  const className =
    "group flex w-full flex-col focus-visible:outline-none focus-visible:shadow-focus";

  if (isPage && video.url)
    return (
      <a href={video.url} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          dialogRef.current?.showModal();
        }}
        className={className}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
          setSrc(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto w-full max-w-4xl rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/60"
      >
        <div className="flex items-center gap-4 px-6 py-4">
          <h2 id={titleId} className="flex-1 font-display text-xl font-bold">
            {video.title}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Закрити"
            className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        <div className="aspect-video bg-ink">
          {open &&
            (youtubeId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&autoplay=1`}
                title={video.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="size-full"
              />
            ) : (
              src && (
                <video src={src} controls autoPlay className="size-full" />
              )
            ))}
        </div>
      </dialog>
    </>
  );
};
