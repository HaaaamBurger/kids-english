"use client";

import { Camera, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { HomeworkPhoto } from "@/components/homework-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  reviewPhotos,
  useTeacherState,
  type PhotoSubmission,
} from "@/lib/teacher-store";

const NOTE_MAX = 300;

const timeFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

/** Photos of written homework: new ones first; the teacher opens them big and writes back. */
export const PhotoInbox = () => {
  const { photoSubmissions } = useTeacherState();
  if (photoSubmissions.length === 0) return null;

  const items = photoSubmissions.toSorted(
    (a, b) =>
      Number(Boolean(a.reviewedAt)) - Number(Boolean(b.reviewedAt)) ||
      b.submittedAt.localeCompare(a.submittedAt),
  );
  const fresh = photoSubmissions.filter((item) => !item.reviewedAt).length;

  return (
    <section aria-labelledby="photo-inbox-heading" className="mb-8">
      <h2
        id="photo-inbox-heading"
        className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-ink"
      >
        <Camera
          aria-hidden="true"
          className="size-5 text-sky-700"
          strokeWidth={2.25}
        />
        Фото домашніх
        {fresh > 0 && <Badge tone="pink">Нових: {fresh}</Badge>}
      </h2>
      <ul className="flex flex-col gap-3">
        {items.map((submission) => (
          <li key={submission.id}>
            <PhotoCard submission={submission} />
          </li>
        ))}
      </ul>
    </section>
  );
};

const PhotoCard = ({ submission }: { submission: PhotoSubmission }) => {
  const { students, lessons } = useTeacherState();
  const student = students.find((item) => item.id === submission.studentId);
  const lesson = lessons.find((item) => item.id === submission.lessonId);
  const [note, setNote] = useState(submission.teacherNote ?? "");
  const [opened, setOpened] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const name = student?.name ?? "Учень";

  const save = (event: FormEvent) => {
    event.preventDefault();
    reviewPhotos(submission.id, note.trim());
  };

  const open = (photoId: string) => {
    setOpened(photoId);
    dialogRef.current?.showModal();
  };

  return (
    <article className="flex gap-4 rounded-card border-2 border-line bg-surface-card p-5">
      <GroupAvatar avatar={student?.avatar} size="md" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-ink-muted">
            <span className="font-bold text-ink">{name}</span> надіслав(ла) фото
            до «{lesson?.topic ?? "домашнього"}» ·{" "}
            {timeFormatter.format(new Date(submission.submittedAt))}
          </p>
          {submission.reviewedAt ? (
            <Badge tone="lime">Перевірено</Badge>
          ) : (
            <Badge tone="pink">Нове</Badge>
          )}
        </div>
        {lesson?.writtenTask && (
          <p className="text-sm text-ink">Завдання: {lesson.writtenTask}</p>
        )}
        <ul className="flex flex-wrap gap-2">
          {submission.photoIds.map((photoId, index) => (
            <li key={photoId}>
              <button
                type="button"
                onClick={() => open(photoId)}
                aria-label={`Відкрити фото ${index + 1} від ${name}`}
                className="block overflow-hidden rounded-[14px] border-2 border-line hover:border-brand-500 focus-visible:outline-none focus-visible:shadow-focus"
              >
                <HomeworkPhoto photoId={photoId} alt="" className="size-32" />
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={save} className="flex flex-col gap-2">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-bold text-ink">
              Відгук для {name} (побачить дитина)
            </span>
            <textarea
              value={note}
              maxLength={NOTE_MAX}
              rows={2}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Наприклад: Молодець! У вправі 2 перевір закінчення -s."
              className="rounded-[14px] border-2 border-line-control bg-surface-card px-3 py-2 text-sm text-ink focus:border-brand-500 focus:shadow-focus focus:outline-none"
            />
          </label>
          <Button type="submit" className="self-start px-5 py-2 text-base">
            {submission.reviewedAt
              ? "Оновити відгук"
              : "Перевірено, надіслати відгук"}
          </Button>
        </form>
      </div>
      <dialog
        ref={dialogRef}
        aria-label={`Фото від ${name}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto max-h-[92vh] max-w-[92vw] rounded-card bg-surface-card p-0 backdrop:bg-ink/70"
      >
        <div className="relative p-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Закрити"
            className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full bg-surface-card text-ink shadow focus-visible:outline-none focus-visible:shadow-focus"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>
          {opened && (
            <HomeworkPhoto
              photoId={opened}
              alt={`Домашнє від ${name}`}
              className="max-h-[85vh] w-auto rounded-[14px] object-contain"
            />
          )}
        </div>
      </dialog>
    </article>
  );
};
