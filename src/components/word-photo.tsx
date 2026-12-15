"use client";

import { ImagePlus, LoaderCircle, Search, Trash2, Upload, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { deletePhoto, loadPhoto, savePhoto, shrinkPhoto } from "@/lib/photo-store";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import { setWordImage, useTeacherState } from "@/lib/teacher-store";
import {
  builtInPicture,
  isBuiltInPicture,
  wordImageKey,
  type WordImage,
  type WordPhotoCredit,
  type WordPhotoOption,
} from "@/lib/word-image";

/** A card photo needs no more: the card is at most ~600 px wide. Keeps each file ~40–80 KB. */
const CARD_PHOTO_SIDE = 720;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** The photo on this word's card: the teacher's own, else the app's ready picture of the word, if any. */
export const useWordImage = (term: string): WordImage | undefined =>
  useTeacherState().wordImages[wordImageKey(term)] ?? builtInPicture(term);

type StoredPhoto = { status: "loading" } | { status: "missing" } | { status: "ready"; url: string };

/** Reads a photo from this browser's photo storage as an object URL. */
export const useStoredPhoto = (photoId: string | undefined): StoredPhoto => {
  const [loaded, setLoaded] = useState<{
    id: string;
    photo: StoredPhoto;
  } | null>(null);

  useEffect(() => {
    if (!photoId || isBuiltInPicture(photoId)) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    loadPhoto(photoId)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setLoaded({ id: photoId, photo: { status: "missing" } });
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setLoaded({ id: photoId, photo: { status: "ready", url: objectUrl } });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ id: photoId, photo: { status: "missing" } });
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  if (!photoId) return { status: "missing" };
  if (isBuiltInPicture(photoId)) return { status: "ready", url: photoId };
  return loaded?.id === photoId ? loaded.photo : { status: "loading" };
};

/** "Фото: Matthew Henry · CC0 · StockSnap", as the open licence asks. */
export const creditLine = (credit: WordPhotoCredit) =>
  `Фото: ${credit.creator} · ${credit.license} · ${credit.sourceName}`;

/** The word's photo, or nothing at all when it has none (or it isn't on this device). */
export const WordPhoto = ({
  image,
  alt,
  className,
}: {
  image: WordImage | undefined;
  alt: string;
  className?: string;
}) => {
  const photo = useStoredPhoto(image?.photoId);
  if (!image || photo.status === "missing") return null;
  if (photo.status === "loading")
    return <span aria-hidden="true" className={cn("block animate-pulse bg-surface-muted", className)} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a local blob URL, next/image can't optimise it
    <img src={photo.url} alt={alt} lang="en" className={cn("object-cover", className)} />
  );
};

const askServer = async (body: { word: string } | { id: string }) =>
  fetch("/api/word-photos", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await teacherAuthHeaders()),
    },
    body: JSON.stringify(body),
  });

const errorText = async (response: Response, fallback: string) => {
  const data: unknown = await response.json().catch(() => null);
  return data && typeof data === "object" && "error" in data && typeof data.error === "string" ? data.error : fallback;
};

const replaceImage = async (term: string, blob: Blob, credit?: WordPhotoCredit, previous?: WordImage) => {
  const photoId = await savePhoto(await shrinkPhoto(blob, CARD_PHOTO_SIDE));
  setWordImage(term, credit ? { photoId, credit } : { photoId });
  if (previous && !isBuiltInPicture(previous.photoId)) void deletePhoto(previous.photoId).catch(() => undefined);
};

type SearchState =
  | { status: "idle" }
  | { status: "searching" }
  | { status: "done"; options: WordPhotoOption[] }
  | { status: "error"; message: string };

/**
 * The photo slot of one word: a small preview, and on click a window to pick a photo from
 * the free library, upload her own, or take the photo off.
 */
export const WordPhotoButton = ({ term, className }: { term: string; className?: string }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const image = useWordImage(term);
  const word = term.trim();

  return (
    <>
      <button
        type="button"
        disabled={!word}
        onClick={() => dialogRef.current?.showModal()}
        aria-label={
          word
            ? image
              ? `Фото до слова «${word}»: замінити або прибрати`
              : `Додати фото до слова «${word}»`
            : "Фото: спершу впишіть слово"
        }
        className={cn(
          "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line-control bg-surface-muted text-ink-muted hover:border-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-50",
          image && "border-solid",
          className,
        )}
      >
        {image ? (
          <WordPhoto image={image} alt="" className="size-full" />
        ) : (
          <ImagePlus aria-hidden="true" className="size-6" strokeWidth={2.25} />
        )}
      </button>
      {word && <WordPhotoDialog dialogRef={dialogRef} term={word} image={image} />}
    </>
  );
};

const WordPhotoDialog = ({
  dialogRef,
  term,
  image,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  term: string;
  image: WordImage | undefined;
}) => {
  const titleId = useId();
  const fileId = useId();
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const close = () => dialogRef.current?.close();

  const runSearch = async () => {
    setSearch({ status: "searching" });
    setMessage("");
    try {
      const response = await askServer({ word: term });
      if (!response.ok) {
        setSearch({
          status: "error",
          message: await errorText(response, "Не вдалося знайти фото."),
        });
        return;
      }
      const data = (await response.json()) as { options: WordPhotoOption[] };
      setSearch({ status: "done", options: data.options });
    } catch {
      setSearch({
        status: "error",
        message: "Немає зв’язку з сервером. Спробуйте ще раз.",
      });
    }
  };

  const pick = async (option: WordPhotoOption) => {
    setSavingId(option.id);
    setMessage("");
    try {
      const response = await askServer({ id: option.id });
      if (!response.ok) {
        setMessage(await errorText(response, "Не вдалося взяти це фото. Оберіть інше."));
        return;
      }
      const credit: WordPhotoCredit = {
        title: option.title,
        creator: option.creator,
        license: option.license,
        licenseUrl: option.licenseUrl,
        pageUrl: option.pageUrl,
        sourceName: option.sourceName,
      };
      await replaceImage(term, await response.blob(), credit, image);
      close();
    } catch {
      setMessage("Не вдалося зберегти фото. Оберіть інше.");
    } finally {
      setSavingId(null);
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Це не фото. Оберіть файл JPG, PNG або WEBP.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setMessage("Файл завеликий (більше 15 МБ). Оберіть менший.");
      return;
    }
    setSavingId("upload");
    setMessage("");
    try {
      await replaceImage(term, file, undefined, image);
      close();
    } catch {
      setMessage("Не вдалося прочитати цей файл. Спробуйте інше фото.");
    } finally {
      setSavingId(null);
    }
  };

  const remove = () => {
    if (!image) return;
    setWordImage(term, null);
    void deletePhoto(image.photoId).catch(() => undefined);
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-full max-w-3xl rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="relative flex flex-col gap-5 p-7">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити"
          className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </button>
        <div className="pr-12">
          <h2 id={titleId} className="font-display text-2xl font-bold">
            Фото до слова <span lang="en">«{term}»</span>
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Фото буде на картці цього слова в усіх уроках. Підберіть із вільної бібліотеки або завантажте своє.
          </p>
        </div>

        {image && (
          <div className="flex items-center gap-4 rounded-[20px] border-2 border-line bg-surface-muted p-3">
            <WordPhoto image={image} alt={term} className="size-24 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold">Зараз на картці</p>
              <p className="text-ink-muted">
                {image.credit ? (
                  <>
                    {creditLine(image.credit)}.{" "}
                    <a
                      href={image.credit.pageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-brand-700 underline"
                    >
                      Сторінка фото
                    </a>
                  </>
                ) : isBuiltInPicture(image.photoId) ? (
                  "Готова картинка yapigo: завантажте своє фото, щоб замінити"
                ) : (
                  "Ваше фото"
                )}
              </p>
            </div>
            {!isBuiltInPicture(image.photoId) && (
            <button
              type="button"
              onClick={remove}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold text-ink-danger hover:bg-surface-card focus-visible:outline-none focus-visible:shadow-focus"
            >
              <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.25} />
              Прибрати
            </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void runSearch()} disabled={search.status === "searching" || savingId !== null}>
            {search.status === "searching" ? (
              <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
            ) : (
              <Search aria-hidden="true" className="size-5" strokeWidth={2.5} />
            )}
            {search.status === "done" ? "Шукати ще раз" : "Підібрати фото"}
          </Button>
          <label
            htmlFor={fileId}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-6 py-3 text-lg font-bold text-ink hover:bg-surface-muted has-focus-visible:shadow-focus",
              savingId !== null && "pointer-events-none opacity-50",
            )}
          >
            {savingId === "upload" ? (
              <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
            ) : (
              <Upload aria-hidden="true" className="size-5" strokeWidth={2.5} />
            )}
            Завантажити своє
            <input
              id={fileId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(event) => {
                void upload(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
        </div>

        <p role="status" className="min-h-5 text-sm font-semibold text-ink-danger empty:min-h-0">
          {search.status === "error" ? search.message : message}
        </p>

        {search.status === "done" &&
          (search.options.length === 0 ? (
            <p className="text-sm text-ink-muted">Для цього слова безпечних фото не знайшлося. Завантажте своє.</p>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-ink-muted">
                Оберіть одне. Усі фото з відкритою ліцензією: їх можна показувати на уроках, автора вказано під фото.
              </p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {search.options.map((option) => (
                  <li key={option.id} className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => void pick(option)}
                      disabled={savingId !== null}
                      aria-label={`Обрати фото «${option.title}», ${creditLine(option)}`}
                      className="relative aspect-[4/3] overflow-hidden rounded-2xl border-2 border-line bg-surface-muted hover:border-brand-500 focus-visible:outline-none focus-visible:shadow-focus disabled:cursor-wait"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- a preview from the photo library, shown only to the teacher */}
                      <img src={option.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" />
                      {savingId === option.id && (
                        <span className="absolute inset-0 flex items-center justify-center bg-ink/50">
                          <LoaderCircle
                            aria-hidden="true"
                            className="size-8 animate-spin text-white motion-reduce:animate-none"
                          />
                        </span>
                      )}
                    </button>
                    <p className="truncate text-xs text-ink-muted" title={creditLine(option)}>
                      {option.creator} · {option.license}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-ink-muted">Фото з Openverse: StockSnap, Rawpixel, Wikimedia Commons.</p>
            </div>
          ))}
      </div>
    </dialog>
  );
};
