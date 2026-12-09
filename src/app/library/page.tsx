"use client";

import {
  BookA,
  FileText,
  LayoutGrid,
  Presentation,
  Search,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Squiggle } from "@/components/squiggle";
import { Select } from "@/components/ui/field";
import { Toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { loadSharedVideos } from "@/lib/shared-base";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import type { FoundVideo } from "@/lib/videos";
import { AddVideoDialog } from "@/app/teacher/worksheets/_components/add-video-dialog";
import { VideoCard } from "@/app/teacher/worksheets/_components/video-card";
import {
  GrammarCard,
  ReadyLessonCard,
  WordSetCard,
  WorksheetCard,
} from "./_components/library-cards";
import {
  KIND_LABELS,
  libraryItems,
  type LibraryItem,
  type LibraryKind,
} from "./_components/library-items";

type Kind = "all" | LibraryKind;

const KINDS: { value: Kind; label: string; icon: LucideIcon }[] = [
  { value: "all", label: "Усе", icon: LayoutGrid },
  { value: "lesson", label: KIND_LABELS.lesson, icon: Presentation },
  { value: "worksheet", label: KIND_LABELS.worksheet, icon: FileText },
  { value: "video", label: KIND_LABELS.video, icon: Video },
  { value: "words", label: KIND_LABELS.words, icon: BookA },
  { value: "grammar", label: KIND_LABELS.grammar, icon: Sparkles },
];

/** Order of the sections when "Усе" is chosen. */
const SECTION_ORDER: LibraryKind[] = ["lesson", "words", "grammar", "worksheet", "video"];

/**
 * «Бібліотека»: everything a teacher can take into a lesson, found in one search.
 * Ready lessons, word sets, grammar topics, worksheets and videos.
 */
const LibraryPage = () => {
  const { groups, videos } = useTeacherState();
  const isClient = useIsClient();
  const [kind, setKind] = useState<Kind>("all");
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState("");
  const [shared, setShared] = useState<FoundVideo[]>([]);
  const [toast, setToast] = useState({ key: 0, message: "" });

  useEffect(() => {
    void loadSharedVideos().then(setShared);
  }, []);

  const items = useMemo(
    () => libraryItems([...videos.map((video) => ({ ...video, mine: true })), ...shared]),
    [videos, shared],
  );

  if (!isClient) return null;

  const showMessage = (message: string) =>
    setToast((current) => ({ key: current.key + 1, message }));
  const activeGroupId = groupId || groups[0]?.id;
  const term = query.trim().toLowerCase();
  const found = items.filter(
    (item) => (kind === "all" || item.kind === kind) && (!term || item.search.includes(term)),
  );


  return (
    <>
      <section className="relative mb-10 overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 px-12 pt-12 pb-12 text-white">
        <span aria-hidden="true" className="absolute -top-24 -left-16 size-72 rounded-full bg-brand-400/40 blur-3xl" />
        <span aria-hidden="true" className="absolute right-40 -bottom-32 size-80 rounded-full bg-pink-100/20 blur-3xl" />
        <span aria-hidden="true" className="absolute top-10 right-8 size-24 rounded-full bg-lime-300" />
        <Squiggle variant="loop" className="top-6 right-56 w-40 text-white/15" />

        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-bold backdrop-blur">
            <span aria-hidden="true">🐾</span> Бібліотека для вчителів
          </span>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] font-bold text-balance">
            Що вивчаємо сьогодні?
          </h1>
          <p className="mt-3 text-lg text-brand-100">
            Готові уроки, слова, граматика, воркшіти й відео-квізи. Знайдіть тему і додайте у свою групу.
          </p>
        </div>

        <div className="relative mt-10">
          <div className="pointer-events-none absolute right-14 bottom-[calc(100%-3.25rem)] w-72">
            <p className="absolute top-10 -left-36 rounded-3xl rounded-br-md bg-white px-4 py-2.5 font-bold text-ink shadow-lg">
              Гав! Що шукаємо?
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- our mascot with a transparent background */}
            <img src="/mascot/mishelka.webp" alt="Мішелька" className="w-full drop-shadow-2xl" />
          </div>

          <div className="relative z-10 flex items-center gap-2 rounded-full bg-surface-card p-2 shadow-[0_20px_50px_-15px_rgb(30_0_60/0.5)]">
            <div role="radiogroup" aria-label="Що шукаємо" className="flex shrink-0 gap-1">
              {KINDS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={kind === value}
                  onClick={() => setKind(value)}
                  className={cn(
                    "flex w-[5.5rem] flex-col items-center gap-0.5 rounded-full px-2 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                    kind === value
                      ? "bg-brand-600 text-white"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
                  {label}
                </button>
              ))}
            </div>
            <span aria-hidden="true" className="h-10 w-0.5 shrink-0 bg-line" />
            <label className="flex min-w-0 flex-1 items-center gap-2 px-3">
              <span className="sr-only">Пошук</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Тема чи слово: winter, can, snow…"
                className="w-full bg-transparent text-lg font-semibold text-ink placeholder:text-ink-subtle focus:outline-none"
              />
            </label>
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-lime-300 text-ink"
            >
              <Search className="size-6" strokeWidth={2.5} />
            </span>
          </div>
        </div>

      </section>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-bold text-ink">
          {term ? `Знайдено: ${found.length}` : "Усе в бібліотеці"}
        </p>
        <div className="flex items-center gap-3">
          {groups.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink-muted">Додаю в групу:</span>
              <div className="w-60">
                <Select
                  value={activeGroupId}
                  onChange={(event) => setGroupId(event.target.value)}
                  aria-label="Група"
                  className="rounded-full! border-line! bg-surface-card! py-2.5!"
                >
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}
          <AddVideoDialog onDone={showMessage} />
        </div>
      </div>

      {found.length === 0 ? (
        <p className="text-lg text-ink-muted">Нічого не знайдено. Спробуйте іншу тему.</p>
      ) : (
        <div className="flex flex-col gap-10">
          {SECTION_ORDER.map((section) => {
            const inSection = found.filter((item) => item.kind === section);
            if (inSection.length === 0) return null;
            return (
              <section key={section} aria-label={KIND_LABELS[section]}>
                {kind === "all" && (
                  <h2 className="mb-4 font-display text-2xl font-bold text-ink">
                    {KIND_LABELS[section]}{" "}
                    <span className="font-sans text-base font-semibold text-ink-subtle tabular-nums">
                      ({inSection.length})
                    </span>
                  </h2>
                )}
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-5">
                  {inSection.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      groupId={activeGroupId}
                      onMessage={showMessage}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {toast.key > 0 && <Toast key={toast.key} message={toast.message} />}
    </>
  );
};

const ItemCard = ({
  item,
  groupId,
  onMessage,
}: {
  item: LibraryItem;
  groupId?: string;
  onMessage: (message: string) => void;
}) => {
  switch (item.kind) {
    case "lesson":
      return (
        <ReadyLessonCard
          title={item.title}
          cover={item.cover}
          readyId={item.readyId}
          wordCount={item.wordCount}
          grammar={item.grammar}
          groupId={groupId}
        />
      );
    case "words":
      return (
        <WordSetCard
          title={item.title}
          lessonTitle={item.lessonTitle}
          words={item.words}
          groupId={groupId}
          onMessage={onMessage}
        />
      );
    case "grammar":
      return <GrammarCard template={item.template} />;
    case "worksheet":
      return <WorksheetCard sheet={item.sheet} groupId={groupId} />;
    case "video":
      return <VideoCard video={item.video} onMessage={onMessage} />;
  }
};

export default LibraryPage;
