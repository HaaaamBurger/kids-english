"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { HomeworkPhoto } from "@/components/homework-photo";
import { deletePhoto, savePhoto, shrinkPhoto } from "@/lib/photo-store";
import { Snowflake, Sparkles } from "@/components/hero-doodles";
import { formatDueDate } from "@/lib/due-date";
import { setTopicCover, topicCoverKey, useTeacherState, type Lesson } from "@/lib/teacher-store";
import { coverEmojiFor } from "@/lib/topic-cover";
import { cardScript, cardSerif } from "./holiday-fonts";
import { BrandCover } from "./brand-cover";
import { useIsFestive } from "./slide-theme";

/** Same size as the topic covers in «Мої теми». */
const COVER_SIDE = 900;

/** The title slide: the brandbook's poster, or a holiday card. */
export const CoverSlide = ({ lesson }: { lesson: Lesson }) =>
  useIsFestive() ? <HolidayCover lesson={lesson} /> : <BrandCover lesson={lesson} />;

/**
 * The holiday title slide, like a deck's first page: everything centred — the topic big, the grammar, the date —
 * with the topic's picture as a tilted instant photo beside it.
 */
const HolidayCover = ({ lesson }: { lesson: Lesson }) => {
  const { topicCovers } = useTeacherState();
  const photoId = topicCovers?.[topicCoverKey(lesson.topic)];
  const words = lesson.words.map((word) => (word.split("—")[0] ?? word).trim());
  const grammar = (lesson.grammarTopic ?? "")
    .split(" · ")
    .map((title) => title.trim())
    .filter(Boolean);

  return (
    <section
      aria-labelledby="cover-title"
      className="flex flex-1 items-center-safe justify-center gap-16 px-4"
    >
      <div className="flex max-w-[34rem] flex-col items-center gap-5 text-center">
        {lesson.date && (
          <p className="rounded-full bg-brand-600 px-4 py-1 text-lg font-bold text-white">
            Урок · {formatDueDate(lesson.date)}
          </p>
        )}
        <h1
          id="cover-title"
          lang="en"
          className={`${cardScript.className} text-[7rem] leading-[1.05] font-normal text-balance text-brand-800 drop-shadow-[0_3px_0_rgb(255_255_255/0.5)]`}
        >
          {lesson.slides?.title || lesson.topic}
        </h1>
        <span aria-hidden="true" className="-mt-4 flex items-center gap-3 text-2xl text-brand-600">
          <span className="h-0.5 w-16 bg-current opacity-40" />✦
          <span className="h-0.5 w-16 bg-current opacity-40" />
        </span>
        {grammar.length > 0 && (
          <p
            lang="en"
            className={`${cardSerif.className} text-3xl font-semibold text-balance text-brand-700 italic`}
          >
            {grammar.join(" · ")}
          </p>
        )}
      </div>

      {/* Sized in rem like the whole deck, with room around it, so the frame's shadow is never cut off. */}
      <div className="aspect-[4/5] h-[26rem] shrink-0">
        <CoverPhoto topic={lesson.topic} photoId={photoId} emoji={coverEmojiFor([lesson.topic, ...words])} />
      </div>
    </section>
  );
};

/**
 * The topic's picture as a tilted instant photo with tape. The teacher can put her own photo right here on the slide
 * (it is the topic's cover, so «Мої теми» shows it too); without one, the topic's emoji.
 */
const CoverPhoto = ({ topic, photoId, emoji }: { topic: string; photoId?: string; emoji: string }) => (
  <div className="group/cover relative mx-auto size-full rotate-2">
    <div className="h-full rounded-[34px] bg-brand-600 p-2.5 shadow-[0_18px_34px_rgb(66_10_14/0.3)] ring-4 ring-gold-100/80 ring-inset">
      <div className="relative h-full overflow-hidden rounded-[26px] bg-[linear-gradient(160deg,var(--color-brand-200)_0%,var(--color-brand-100)_70%)]">
        {photoId ? (
          <HomeworkPhoto photoId={photoId} alt="" className="size-full" />
        ) : (
          <span aria-hidden="true" className="grid size-full place-items-center text-[10rem]">
            {emoji}
          </span>
        )}
      </div>
    </div>
    <Snowflake className="absolute -top-6 -left-6 size-16 rotate-12 text-brand-500" />
    <Sparkles className="absolute -right-5 -bottom-5 size-14 text-lime-500" />

    <CoverPhotoControls topic={topic} photoId={photoId} />
  </div>
);

/** «Додати фото» and its bin over the cover's picture, shown when the teacher points at it (inside a `group/cover`). */
export const CoverPhotoControls = ({ topic, photoId }: { topic: string; photoId?: string }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const { busy, pick, remove } = useTopicCoverPhoto(topic, photoId);

  return (
    <>
      <div className="absolute top-6 right-6 flex gap-2 opacity-0 transition-opacity group-focus-within/cover:opacity-100 group-hover/cover:opacity-100 [@media(hover:none)]:opacity-100">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-sm font-bold text-brand-700 shadow-[0_3px_0_rgb(0_0_0/0.14)] hover:bg-white focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-60"
        >
          <ImagePlus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          {busy ? "…" : photoId ? "Змінити фото" : "Додати фото"}
        </button>
        {photoId && (
          <button
            type="button"
            onClick={remove}
            aria-label="Прибрати фото"
            className="grid size-8 place-items-center rounded-full bg-white/95 text-ink shadow-[0_3px_0_rgb(0_0_0/0.14)] hover:bg-white focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </>
  );
};

/** Puts the teacher's own photo as the topic's cover (the slide and «Мої теми» show it), or takes it away. */
export const useTopicCoverPhoto = (topic: string, photoId: string | undefined) => {
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      setTopicCover(topic, await savePhoto(await shrinkPhoto(file, COVER_SIDE)));
      if (photoId) void deletePhoto(photoId);
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    setTopicCover(topic, null);
    if (photoId) void deletePhoto(photoId);
  };

  return { busy, pick, remove };
};
