"use client";

import { ArrowLeft, ArrowRight, ChevronsLeft, ChevronsRight, Volume2 } from "lucide-react";
import { useState } from "react";
import { WordPhoto, WordPhotoButton, useWordImage } from "@/components/word-photo";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import type { Lesson } from "@/lib/teacher-store";
import { emojiForWord } from "@/lib/word-emoji";
import { groupLessonWords } from "@/lib/word-groups";
import { parseLessonWords, type LessonWord } from "@/lib/word-progress";
import { BOARD_BUTTON_PRIMARY } from "./lesson-board";
import { SlideRibbon } from "./slide-ribbon";
import { useIsFestive } from "./slide-theme";
import { useSlideKeys } from "./use-slide-keys";

type Topic = { id: string; title: string; words: LessonWord[] };

/** One slide per word of a topic, then the topic's poster with all its words together. */
type Slide = { kind: "topic"; topic: Topic } | { kind: "word"; topic: Topic; word: LessonWord };

const ALL_WORDS_TITLE = "Слова уроку";

const WORD_ARROW =
  "grid size-10 shrink-0 place-items-center rounded-full border-2 border-line-strong bg-surface-card text-ink transition-transform hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus active:scale-95 disabled:cursor-not-allowed disabled:opacity-40";

/** The lesson's words by topic in the teacher's order; without topics, all of them as one. */
const lessonTopics = (lesson: Lesson): Topic[] => {
  const groups = groupLessonWords(lesson);
  return groups.length > 0 ? groups : [{ id: "all", title: ALL_WORDS_TITLE, words: parseLessonWords(lesson) }];
};

const slidesOf = (topics: Topic[]): Slide[] =>
  topics.flatMap((topic) => [
    ...topic.words.map((word) => ({ kind: "word" as const, topic, word })),
    { kind: "topic" as const, topic },
  ]);

type WordSlidesProps = {
  lesson: Lesson;
  /** Coming back from the next stage: start on the last slide, like turning back a page. */
  startAtEnd?: boolean;
};

/**
 * The words as a presentation: for each topic one word per slide, big, with its picture, translation and
 * «Послухати», then a poster with all its words together. ← and → turn the slides; past the first or last they pass on to the
 * stage before or after.
 */
export const WordSlides = ({ lesson, startAtEnd = false }: WordSlidesProps) => {
  const topics = lessonTopics(lesson);
  const slides = slidesOf(topics);
  const lastIndex = slides.length - 1;
  const [index, setIndex] = useState(startAtEnd ? lastIndex : 0);
  const slide = slides[index] ?? slides[0];

  useSlideKeys(index, lastIndex, setIndex);

  if (!slide) return null;

  const openTopic = (topicId: string) => setIndex(slides.findIndex((item) => item.topic.id === topicId));
  const openWord = (term: string) =>
    setIndex(slides.findIndex((item) => item.kind === "word" && item.word.term === term));

  return (
    <section aria-label="Слова" className="flex flex-1 flex-col gap-4">
      {topics.length > 1 && (
        <div role="group" aria-label="Теми слів" className="flex flex-wrap justify-center gap-1.5">
          {topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => openTopic(topic.id)}
              aria-pressed={topic.id === slide.topic.id}
              className="rounded-full border-2 border-line-strong bg-surface-card px-3 py-1 text-sm font-bold whitespace-nowrap text-ink transition-transform not-aria-pressed:hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
            >
              {topic.title}
            </button>
          ))}
        </div>
      )}

      {slide.kind === "topic" ? (
        <TopicPoster topic={slide.topic} onOpenWord={openWord} />
      ) : (
        <WordSlide key={slide.word.term} topic={slide.topic} word={slide.word} />
      )}

      <WordsNavigator slides={slides} index={index} onGo={setIndex} />
    </section>
  );
};

/** Where the class is in the words: «Слово 5 з 51», a slider to drag to any word, and jumps to the first and the last. */
const WordsNavigator = ({ slides, index, onGo }: { slides: Slide[]; index: number; onGo: (index: number) => void }) => {
  const lastIndex = slides.length - 1;
  const wordCount = slides.filter((item) => item.kind === "word").length;
  const wordNumber = slides.slice(0, index + 1).filter((item) => item.kind === "word").length;
  const slide = slides[index];
  const position = slide?.kind === "topic" ? `Усі слова теми «${slide.topic.title}»` : `Слово ${wordNumber} з ${wordCount}`;

  return (
    <div className="mt-auto flex items-center gap-3">
      <p aria-live="polite" className="shrink-0 rounded-full bg-brand-600 px-4 py-1.5 font-display text-lg font-bold text-white tabular-nums">
        {position}
      </p>
      <button type="button" onClick={() => onGo(0)} disabled={index === 0} aria-label="До першого слова" title="До першого слова" className={WORD_ARROW}>
        <ChevronsLeft aria-hidden="true" className="size-5" strokeWidth={2.75} />
      </button>
      <button type="button" onClick={() => onGo(index - 1)} disabled={index === 0} aria-label="Попереднє слово" className={WORD_ARROW}>
        <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={2.75} />
      </button>
      <input
        type="range"
        min={0}
        max={lastIndex}
        value={index}
        onChange={(event) => onGo(Number(event.target.value))}
        aria-label="Перейти до слова"
        aria-valuetext={position}
        className="h-2.5 min-w-0 flex-1 cursor-pointer accent-brand-600"
      />
      <button type="button" onClick={() => onGo(index + 1)} disabled={index === lastIndex} aria-label="Наступне слово" className={WORD_ARROW}>
        <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.75} />
      </button>
      <button type="button" onClick={() => onGo(lastIndex)} disabled={index === lastIndex} aria-label="До останнього слова" title="До останнього слова" className={WORD_ARROW}>
        <ChevronsRight aria-hidden="true" className="size-5" strokeWidth={2.75} />
      </button>
    </div>
  );
};

/** Short words big, long words and phrases smaller, so every tile keeps the same calm look. */
const termSize = (term: string) => (term.length <= 8 ? "text-2xl" : term.length <= 14 ? "text-xl" : "text-lg");

/** All the topic's words with their pictures at a glance; a tile opens that word's own slide. */
const TopicPoster = ({ topic, onOpenWord }: { topic: Topic; onOpenWord: (term: string) => void }) => (
  <div className="flex flex-1 flex-col gap-4">
    <SlideRibbon title={topic.title} />
    <ul
      className={cn(
        "grid gap-3 p-1",
        topic.words.length > 8 ? "grid-cols-6" : topic.words.length > 4 ? "grid-cols-4" : "grid-cols-4",
      )}
    >
      {topic.words.map((word, wordIndex) => (
        <li key={word.term}>
          <button
            type="button"
            onClick={() => onOpenWord(word.term)}
            className={cn(
              "flex size-full flex-col items-center gap-1.5 rounded-[22px] border-2 border-line bg-surface-card px-3 pt-3 pb-2.5 text-center shadow-[0_5px_0_rgb(0_0_0/0.14)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
              wordIndex % 2 === 0 ? "-rotate-1" : "rotate-1",
            )}
          >
            <WordIcon term={word.term} className="size-14 text-5xl" />
            <span lang="en" className={cn("leading-tight font-bold text-balance text-ink", termSize(word.term))}>
              {word.term}
            </span>
            {word.translation && (
              <span className={cn("leading-tight text-balance text-ink-muted", word.translation.length > 16 ? "text-sm" : "text-base")}>
                {word.translation}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  </div>
);

/** One word, big: picture on the left; the word, its translation and «Послухати» on the right. */
const WordSlide = ({ topic, word }: { topic: Topic; word: LessonWord }) => (
  <div className="flex flex-1 flex-col gap-8">
    <SlideRibbon title={topic.title} />
    <div className="flex flex-1 items-center gap-12 px-4">
      <WordPicture term={word.term} />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-6">
        <p
          lang="en"
          aria-live="polite"
          className={cn(
            "font-display leading-[0.95] font-bold text-balance text-ink",
            word.term.length <= 12 ? "text-8xl" : word.term.length <= 24 ? "text-6xl" : "text-5xl",
          )}
        >
          {word.term}
        </p>
        {word.translation && <p className="text-4xl font-semibold text-balance text-ink-muted">{word.translation}</p>}
        <button
          type="button"
          onClick={() => speakEnglish(word.term)}
          className={cn(BOARD_BUTTON_PRIMARY, "px-7 py-3.5 text-2xl shadow-[0_5px_0_rgb(0_0_0/0.14)]")}
        >
          <Volume2 aria-hidden="true" className="size-7" strokeWidth={2.5} />
          Послухати
        </button>
      </div>
    </div>
  </div>
);

/** The word's card photo if it has one, else its emoji, else its first letter. Decorative: the word is next to it. */
const WordIcon = ({ term, className }: { term: string; className?: string }) => {
  const image = useWordImage(term);
  if (image) return <WordPhoto image={image} alt="" className={cn("rounded-[18px] object-contain", className)} />;
  const emoji = emojiForWord(term);
  return (
    <span
      aria-hidden="true"
      lang="en"
      className={cn("grid place-items-center leading-none", !emoji && "font-display font-bold text-brand-600", className)}
    >
      {emoji ?? term.charAt(0).toUpperCase()}
    </span>
  );
};

/**
 * The word's picture, big, one width on every slide: it fills that width with round corners and keeps its own shape
 * (a square drawing is square, a photo is wide), so it is never cropped and nothing is drawn around it. The small
 * button in the corner lets the teacher pick a photo (the same photo as in the games).
 */
const WordPicture = ({ term }: { term: string }) => {
  const image = useWordImage(term);
  const isFestive = useIsFestive();
  return (
    <div className={cn("relative shrink-0", isFestive ? "w-[20rem]" : "w-[24rem] -rotate-2")}>
      {image ? (
        <WordPhoto
          image={image}
          alt={term}
          className={cn(
            "block aspect-auto w-full rounded-[2rem] object-cover",
            isFestive ? "max-h-[20rem] shadow-[0_5px_0_rgb(0_0_0/0.14)]" : "max-h-[24rem] border-4 border-ink",
          )}
        />
      ) : (
        <span className="grid aspect-[4/3] w-full place-items-center rounded-[2rem] bg-[linear-gradient(160deg,var(--color-brand-200)_0%,var(--color-brand-100)_55%,var(--color-brand-50)_100%)] shadow-[0_5px_0_rgb(0_0_0/0.14)]">
          <span className="grid size-48 -rotate-6 place-items-center rounded-[40px] bg-white shadow-[0_8px_0_rgb(0_0_0/0.14)]">
            <WordIcon term={term} className="text-9xl" />
          </span>
        </span>
      )}
      <WordPhotoButton term={term} className="absolute right-3 bottom-3 size-12 border-solid bg-white/90" />
    </div>
  );
};
