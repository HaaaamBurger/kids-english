"use client";

import { Camera, Send, X } from "lucide-react";
import { useState } from "react";
import { HomeworkPhoto } from "@/components/homework-photo";
import { cn } from "@/lib/cn";
import { savePhoto, shrinkPhoto } from "@/lib/photo-store";
import {
  submitPhotos,
  useTeacherState,
  type Lesson,
} from "@/lib/teacher-store";
import { GAME_BUTTON_PRIMARY, GAME_BUTTON_WHITE } from "../../../_ui";

const MAX_PHOTOS = 4;

const sentFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

type PhotoHomeworkProps = { lesson: Lesson; studentId: string };

/** Written homework: the task, photos of the notebook, "Надіслати", then the teacher's reply. */
export const PhotoHomework = ({ lesson, studentId }: PhotoHomeworkProps) => {
  const { photoSubmissions } = useTeacherState();
  const sent = photoSubmissions.find(
    (item) => item.lessonId === lesson.id && item.studentId === studentId,
  );
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  if (!lesson.writtenTask) return null;
  const showForm = !sent || editing;

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    setError("");
    setBusy(true);
    try {
      const room = MAX_PHOTOS - photoIds.length;
      const ids = await Promise.all(
        [...files]
          .slice(0, room)
          .map(async (file) => savePhoto(await shrinkPhoto(file))),
      );
      setPhotoIds([...photoIds, ...ids]);
      if (files.length > room) setError(`Можна до ${MAX_PHOTOS} фото.`);
    } catch {
      setError("Не вийшло додати фото. Спробуй інше.");
    } finally {
      setBusy(false);
    }
  };

  const send = () => {
    submitPhotos({
      lessonId: lesson.id,
      groupId: lesson.groupId,
      studentId,
      photoIds,
    });
    setPhotoIds([]);
    setEditing(false);
  };

  return (
    <section
      aria-labelledby={`photo-task-${lesson.id}`}
      className="flex w-full max-w-2xl flex-col gap-3 rounded-[24px] border-[3px] border-b-[6px] border-sky-700/30 bg-sky-100 p-5 text-left"
    >
      <h2
        id={`photo-task-${lesson.id}`}
        className="flex items-center gap-2 font-display text-xl font-bold text-ink"
      >
        <Camera
          aria-hidden="true"
          className="size-6 text-sky-700"
          strokeWidth={2.25}
        />
        Письмове завдання
      </h2>
      <p className="text-lg text-ink">{lesson.writtenTask}</p>

      {sent && !editing && (
        <div className="flex flex-col gap-2 rounded-[16px] bg-surface-card p-3">
          <p className="font-bold text-ink">
            ✓ Надіслано {sentFormatter.format(new Date(sent.submittedAt))}
            {!sent.reviewedAt && " · вчителька ще перевіряє"}
          </p>
          <ul className="flex gap-2">
            {sent.photoIds.map((id, index) => (
              <li key={id}>
                <HomeworkPhoto
                  photoId={id}
                  alt={`Твоє фото ${index + 1}`}
                  className="size-20 rounded-[12px]"
                />
              </li>
            ))}
          </ul>
          {sent.teacherNote && (
            <p className="rounded-[12px] bg-brand-50 px-3 py-2 text-ink">
              💬 Вчителька: «{sent.teacherNote}»
            </p>
          )}
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(GAME_BUTTON_WHITE, "self-start px-4 py-2 text-base")}
          >
            Надіслати ще раз
          </button>
        </div>
      )}

      {showForm && (
        <>
          <p className="text-sm text-ink-muted">
            Сфотографуй зошит, щоб було видно лише сторінку, без обличчя.
          </p>
          {photoIds.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {photoIds.map((id, index) => (
                <li key={id} className="relative">
                  <HomeworkPhoto
                    photoId={id}
                    alt={`Фото ${index + 1}`}
                    className="size-24 rounded-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIds(photoIds.filter((item) => item !== id))
                    }
                    aria-label={`Прибрати фото ${index + 1}`}
                    className="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full bg-surface-card text-ink shadow focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <X aria-hidden="true" className="size-4" strokeWidth={3} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {photoIds.length < MAX_PHOTOS && (
              <label
                className={cn(
                  GAME_BUTTON_WHITE,
                  "cursor-pointer px-5 py-2.5 text-lg has-focus-visible:shadow-focus",
                  busy && "opacity-60",
                )}
              >
                <Camera
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.5}
                />
                {busy
                  ? "Додаю…"
                  : photoIds.length === 0
                    ? "Додати фото"
                    : "Ще фото"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  aria-label="Додати фото домашнього"
                  disabled={busy}
                  onChange={(event) => {
                    void addPhotos(event.target.files);
                    event.target.value = "";
                  }}
                  className="sr-only"
                />
              </label>
            )}
            <button
              type="button"
              onClick={send}
              disabled={photoIds.length === 0 || busy}
              className={cn(
                GAME_BUTTON_PRIMARY,
                "px-5 py-2.5 text-lg disabled:opacity-50",
              )}
            >
              <Send aria-hidden="true" className="size-5" strokeWidth={2.5} />
              Надіслати вчительці
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm font-bold text-ink-danger">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
};
