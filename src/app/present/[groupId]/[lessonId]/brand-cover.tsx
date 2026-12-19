"use client";

import Image from "next/image";
import { HomeworkPhoto } from "@/components/homework-photo";
import { giantFontFamily } from "@/app/teacher/_components/dashboard/giant-font";
import { cn } from "@/lib/cn";
import { formatDueDate } from "@/lib/due-date";
import { topicCoverKey, useTeacherState, type Lesson } from "@/lib/teacher-store";
import { coverEmojiFor } from "@/lib/topic-cover";
import { CoverPhotoControls } from "./cover-slide";

const CYRILLIC = /\p{Script=Cyrillic}/u;
const LONG_TITLE = 14;

/** The title slide as the brandbook's banner: cream bubbly letters on violet, and Мішелька the teacher beside them. */
export const BrandCover = ({ lesson }: { lesson: Lesson }) => {
  const { topicCovers } = useTeacherState();
  const photoId = topicCovers?.[topicCoverKey(lesson.topic)];
  const title = lesson.slides?.title || lesson.topic;
  const words = lesson.words.map((word) => (word.split("—")[0] ?? word).trim());
  const grammar = (lesson.grammarTopic ?? "")
    .split(" · ")
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <section aria-labelledby="cover-title" className="flex flex-1 items-center justify-between gap-12 px-6">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-6">
        {lesson.date && (
          <p className="-rotate-2 rounded-full border-4 border-ink bg-lime-500 px-5 py-1 text-xl font-bold text-ink">
            Урок · {formatDueDate(lesson.date)}
          </p>
        )}
        <h1
          id="cover-title"
          lang="en"
          // The bubbly brand face has no Cyrillic, so a Ukrainian title is set in heavy Nunito.
          style={CYRILLIC.test(title) ? undefined : { fontFamily: giantFontFamily }}
          className={cn(
            "leading-[0.95] text-balance text-cream",
            CYRILLIC.test(title) && "font-bold",
            title.length > LONG_TITLE ? "text-[5.5rem]" : "text-[8.5rem]",
          )}
        >
          {title}
        </h1>
        {grammar.length > 0 && (
          <p lang="en" className="text-4xl font-bold text-balance text-lime-500">
            {grammar.join(" · ")}
          </p>
        )}
      </div>

      <div className="group/cover relative h-[30rem] w-[27rem] shrink-0">
        {photoId ? (
          <div className="size-full rotate-2 overflow-hidden rounded-[34px] border-[10px] border-cream outline-4 outline-ink">
            <HomeworkPhoto photoId={photoId} alt="" className="size-full" />
          </div>
        ) : (
          <MishelkaTeacher emoji={coverEmojiFor([lesson.topic, ...words])} />
        )}
        <CoverPhotoControls topic={lesson.topic} photoId={photoId} />
      </div>
    </section>
  );
};

/** Мішелька with her pointer and the topic's emoji in a speech bubble. */
const MishelkaTeacher = ({ emoji }: { emoji: string }) => (
  <>
    <Image
      src="/mascot/poses/teach-outline.png"
      alt=""
      width={772}
      height={879}
      priority
      className="absolute bottom-0 left-0 h-[27rem] w-auto"
    />
    <span
      aria-hidden="true"
      className="absolute top-0 -left-10 grid size-32 -rotate-6 place-items-center rounded-[36px] border-4 border-ink bg-lime-500 text-7xl"
    >
      {emoji}
    </span>
  </>
);
