"use client";

import { Check, ChevronLeft, ChevronRight, ImagePlus, Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIsClient } from "@/lib/teacher-store";
import {
  fromScenarioDraft,
  ScenarioEditor,
  toScenarioDraft,
  type ScenarioDraft,
} from "@/app/teacher/groups/[groupId]/lessons/new/_components/scenario-editor";
import { cn } from "@/lib/cn";
import {
  DEFAULT_PRESENTATION_THEME,
  PRESENTATION_THEMES,
  topicCoverKey,
  updateLesson,
  useTeacherState,
  type Lesson,
  type SlidePattern,
} from "@/lib/teacher-store";
import { CHRISTMAS_THEME } from "./christmas-stickers";
import { useTopicCoverPhoto } from "./cover-slide";
import { isFestiveTheme, SLIDE_CARD_TONES, SLIDE_PATTERNS } from "./slide-patterns";

/**
 * The pencil in the corner of the class slides: opens a panel where the teacher changes the whole presentation —
 * the cover, the print, and every stage of the scenario — and sees the slides change behind it.
 */
export const SlideEditor = ({ lesson }: { lesson: Lesson }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isClient = useIsClient();
  // On the page itself, not inside the slide card: the card contains its layout, which would pin «fixed» to it.
  if (!isClient) return null;

  const isFestive = isFestiveTheme(lesson.slides?.theme);

  return createPortal(
    <div style={isFestive ? CHRISTMAS_THEME : undefined}>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Редагувати слайди"
        title="Редагувати слайди"
        className={cn(
          "fixed top-6 right-6 z-40 grid size-14 place-items-center rounded-full transition-[transform,background-color] hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95",
          isFestive
            ? "border-2 border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20"
            : "border-3 border-ink bg-cream text-ink hover:bg-lime-300",
        )}
      >
        <Pencil aria-hidden="true" className="size-6" strokeWidth={2.5} />
      </button>
      {isOpen && <EditorPanel lesson={lesson} onClose={() => setIsOpen(false)} />}
    </div>,
    document.body,
  );
};

const EditorPanel = ({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) => {
  const [draft, setDraft] = useState<ScenarioDraft>(() => toScenarioDraft(lesson.scenario));
  const hasGrammar = Boolean(lesson.grammarTopic);
  const materials = lesson.materials ?? [];

  const changeScenario = (patch: Partial<ScenarioDraft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    updateLesson(lesson.id, { ...lesson, scenario: fromScenarioDraft(next, materials, hasGrammar) });
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="slide-editor-title" className="fixed inset-0 z-50 flex justify-end">
      <button type="button" aria-label="Закрити" onClick={onClose} className="absolute inset-0 bg-ink/30" />
      <div className="relative flex h-full w-[min(620px,100vw)] flex-col bg-surface-page shadow-[-12px_0_40px_rgb(0_0_0/0.25)]">
        <header className="flex items-center gap-3 border-b-2 border-line bg-surface-card px-6 py-4">
          <Pencil aria-hidden="true" className="size-6 text-ink-brand" strokeWidth={2.5} />
          <h2 id="slide-editor-title" className="font-display text-2xl font-bold text-ink">
            Редагування презентації
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 font-bold text-white focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Check aria-hidden="true" className="size-5" strokeWidth={3} />
            Готово
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <p className="mb-5 text-sm text-ink-muted">Зміни зберігаються одразу — слайди позаду оновлюються.</p>
          <section aria-labelledby="edit-cover" className="mb-8 rounded-[24px] bg-surface-card p-5">
            <h3 id="edit-cover" className="mb-4 font-display text-xl font-bold text-ink">
              ⭐ Обкладинка і стиль
            </h3>
            <CoverEditor lesson={lesson} />
          </section>
          <section aria-labelledby="edit-stages">
            <h3 id="edit-stages" className="mb-4 font-display text-xl font-bold text-ink">
              🎬 Слайди уроку
            </h3>
            <ScenarioEditor
              draft={draft}
              onChange={changeScenario}
              materials={materials}
              hasGrammar={hasGrammar}
              gameCount={lesson.gameIds.length}
              topics={(lesson.wordGroups ?? []).map((group) => ({
                id: group.id,
                title: group.title,
                count: group.terms.length,
              }))}
            />
          </section>
        </div>
      </div>
    </div>
  );
};

const CoverPhotoField = ({ lesson }: { lesson: Lesson }) => {
  const { topicCovers } = useTeacherState();
  const photoId = topicCovers?.[topicCoverKey(lesson.topic)];
  const { busy, pick, remove } = useTopicCoverPhoto(lesson.topic, photoId);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-bold text-ink-muted">Фото на полароїді</span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-4 py-2 font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-60"
        >
          <ImagePlus aria-hidden="true" className="size-5" strokeWidth={2.5} />
          {busy ? "Завантажую…" : photoId ? "Змінити фото" : "Додати фото"}
        </button>
        {photoId && (
          <button
            type="button"
            onClick={remove}
            className="inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-4 py-2 font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Trash2 aria-hidden="true" className="size-5" strokeWidth={2.5} />
            Прибрати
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
    </div>
  );
};

const saveSlides = (lesson: Lesson, slides: Lesson["slides"]) =>
  updateLesson(lesson.id, { ...lesson, slides: { ...lesson.slides, ...slides } });

const moveWord = (lesson: Lesson, from: number, to: number) => {
  if (to < 0 || to >= lesson.words.length) return;
  const words = [...lesson.words];
  const [moved] = words.splice(from, 1);
  if (moved === undefined) return;
  words.splice(to, 0, moved);
  updateLesson(lesson.id, { ...lesson, words });
};

/** The cover: its title, the order of the words, its photo and the print of all slides. Saved at once. */
const CoverEditor = ({ lesson }: { lesson: Lesson }) => {
  const [title, setTitle] = useState(lesson.slides?.title || lesson.topic);
  const theme = lesson.slides?.theme;
  const saveTitle = () => saveSlides(lesson, { title: title.trim() || undefined });

  return (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-ink-muted">Заголовок слайда</span>
        <input
          id="slide-title-input"
          lang="en"
          value={title}
          maxLength={60}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={saveTitle}
          onKeyDown={(event) => {
            if (event.key === "Enter") saveTitle();
          }}
          className="w-full rounded-[16px] border-2 border-line-strong bg-surface-card px-4 py-2 font-display text-3xl font-bold text-ink focus:shadow-focus focus:outline-none"
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold text-ink-muted">Порядок слів на слайдах «Слова» (стрілками)</span>
        <ul lang="en" className="flex flex-wrap gap-2">
          {lesson.words.map((word, index) => (
            <li
              key={word}
              className="flex items-center gap-1 rounded-full border-2 border-line-strong bg-surface-card py-1 pr-1 pl-1 text-lg font-bold text-ink"
            >
              <button
                type="button"
                onClick={() => moveWord(lesson, index, index - 1)}
                disabled={index === 0}
                aria-label={`Посунути «${word}» лівіше`}
                className="grid size-7 place-items-center rounded-full hover:bg-surface-muted disabled:opacity-30"
              >
                <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={3} />
              </button>
              {(word.split("—")[0] ?? word).trim()}
              <button
                type="button"
                onClick={() => moveWord(lesson, index, index + 1)}
                disabled={index === lesson.words.length - 1}
                aria-label={`Посунути «${word}» правіше`}
                className="grid size-7 place-items-center rounded-full hover:bg-surface-muted disabled:opacity-30"
              >
                <ChevronRight aria-hidden="true" className="size-4" strokeWidth={3} />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold text-ink-muted">Тема</span>
        <div role="radiogroup" aria-label="Тема презентації" className="flex flex-wrap gap-2">
          {PRESENTATION_THEMES.filter((item) => item.ready).map((item) => {
            const isOn = (theme ?? DEFAULT_PRESENTATION_THEME) === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isOn}
                onClick={() => saveSlides(lesson, { theme: item.id })}
                className={cn(
                  "flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-base font-bold focus-visible:outline-none focus-visible:shadow-focus",
                  isOn ? "border-brand-600 text-ink" : "border-line-strong text-ink-muted hover:bg-surface-muted",
                )}
              >
                <span aria-hidden="true">{item.emoji}</span>
                {item.title}
              </button>
            );
          })}
        </div>
      </div>

      {isFestiveTheme(theme) && <HolidayPaperFields lesson={lesson} />}
      <CoverPhotoField lesson={lesson} />
    </div>
  );
};

/** The holiday slide's paper: its colour and print. The brand slides have their own colours, so they don't offer it. */
const HolidayPaperFields = ({ lesson }: { lesson: Lesson }) => (
    <>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold text-ink-muted">Колір картки</span>
        <div role="radiogroup" aria-label="Колір картки" className="flex flex-wrap gap-2">
          {SLIDE_CARD_TONES.map((tone) => {
            const isOn = (lesson.slides?.card ?? "cream") === tone.id;
            return (
              <button
                key={tone.id}
                type="button"
                role="radio"
                aria-checked={isOn}
                onClick={() => saveSlides(lesson, { card: tone.id })}
                className={cn(
                  "flex items-center gap-2 rounded-full border-2 py-1 pr-4 pl-1 text-base font-bold focus-visible:outline-none focus-visible:shadow-focus",
                  isOn ? "border-brand-600 text-ink" : "border-line-strong text-ink-muted hover:bg-surface-muted",
                )}
              >
                <span aria-hidden="true" className="size-7 rounded-full border" style={{ backgroundColor: tone.color, borderColor: tone.border }} />
                {tone.title}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold text-ink-muted">Візерунок слайдів</span>
        <div role="radiogroup" aria-label="Візерунок слайдів" className="flex flex-wrap gap-2">
          {SLIDE_PATTERNS.map((pattern) => {
            const isOn = (lesson.slides?.pattern ?? "sparkles") === pattern.id;
            return (
              <button
                key={pattern.id}
                type="button"
                role="radio"
                aria-checked={isOn}
                onClick={() => saveSlides(lesson, { pattern: pattern.id as SlidePattern })}
                className={cn(
                  "flex items-center gap-2 rounded-full border-2 py-1 pr-4 pl-1 text-base font-bold focus-visible:outline-none focus-visible:shadow-focus",
                  isOn ? "border-brand-600 text-ink" : "border-line-strong text-ink-muted hover:bg-surface-muted",
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-7 rounded-full border border-line bg-brand-100"
                  style={{ ...pattern.style, backgroundSize: "40px 40px" }}
                />
                {pattern.title}
              </button>
            );
          })}
        </div>
      </div>
    </>
);
