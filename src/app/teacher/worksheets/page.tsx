"use client";

import { Backpack, Presentation, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { PageImage } from "@/components/worksheet-sheet";
import { Toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { LEVELS } from "@/lib/catalog/levels";
import { CATALOG_WORKSHEETS } from "@/lib/catalog/worksheets";
import { loadSharedVideos } from "@/lib/shared-base";
import { useIsClient, useTeacherState, type LessonKind } from "@/lib/teacher-store";
import type { FoundVideo } from "@/lib/videos";
import {
  matchesSearch,
  WORKSHEET_QUERY,
  WORKSHEET_SECTIONS,
  type Worksheet,
} from "@/lib/worksheets";
import { AddVideoDialog } from "./_components/add-video-dialog";
import { VideoCard } from "./_components/video-card";

/** Same look as the search on the dashboard: a white pill with a light border. */
const PILL =
  "rounded-full! border-line! bg-surface-card! py-2.5! focus:border-brand-400!";

type Kind = "all" | "worksheet" | "video";

const KINDS: [Kind, string][] = [
  ["all", "Усе"],
  ["worksheet", "Воркшіти"],
  ["video", "Відео"],
];

/**
 * Ready worksheets with clickable fields and videos: hers and the ones other teachers shared.
 * Found together by topic, section and level.
 */
const WorksheetsPage = () => {
  const { groups, videos } = useTeacherState();
  const [kind, setKind] = useState<Kind>("all");
  const [shared, setShared] = useState<FoundVideo[]>([]);
  const [toast, setToast] = useState({ key: 0, message: "" });
  const isClient = useIsClient();
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [level, setLevel] = useState("");
  const [groupId, setGroupId] = useState("");

  useEffect(() => {
    void loadSharedVideos().then(setShared);
  }, []);

  if (!isClient) return null;

  const showMessage = (message: string) =>
    setToast((current) => ({ key: current.key + 1, message }));
  const filter = { query, section, level };
  const foundVideos =
    kind === "worksheet"
      ? []
      : [...videos.map((video) => ({ ...video, mine: true })), ...shared].filter(
          (video) => matchesSearch(video, filter),
        );
  const activeGroupId = groupId || groups[0]?.id;
  const found =
    kind === "video"
      ? []
      : CATALOG_WORKSHEETS.filter((sheet) => matchesSearch(sheet, filter));

  return (
    <>
      <PageHeader title="Воркшіти і відео" />
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="radiogroup"
            aria-label="Тип"
            className="inline-flex gap-1 rounded-full border-2 border-line bg-surface-card p-1"
          >
            {KINDS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                onClick={() => setKind(value)}
                className={cn(
                  "rounded-full px-5 py-2 font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus",
                  kind === value
                    ? "bg-brand-600 text-white"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <AddVideoDialog onDone={showMessage} />
          </div>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <label className="flex h-12 min-w-64 flex-1 items-center gap-2 rounded-full border-2 border-line bg-surface-card px-4 focus-within:border-brand-400 focus-within:shadow-focus">
              <Search aria-hidden="true" className="size-5 shrink-0 text-ink-subtle" />
              <span className="sr-only">Пошук за темою</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Тема: food, there is…"
                className="w-full bg-transparent font-semibold text-ink placeholder:text-ink-subtle focus:outline-none"
              />
            </label>
            <div className="w-48">
              <Select
                value={section}
                onChange={(event) => setSection(event.target.value)}
                aria-label="Розділ"
                className={PILL}
              >
                <option value="">Усі розділи</option>
                {Object.entries(WORKSHEET_SECTIONS).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-40">
              <Select
                value={level}
                onChange={(event) => setLevel(event.target.value)}
                aria-label="Рівень"
                className={PILL}
              >
                <option value="">Усі рівні</option>
                {LEVELS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>
            {groups.length > 1 && (
              <div className="w-64">
                <Select
                  value={activeGroupId}
                  onChange={(event) => setGroupId(event.target.value)}
                  aria-label="Група"
                  className={PILL}
                >
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          {found.length + foundVideos.length === 0 ? (
            <p className="text-lg text-ink-muted">Нічого не знайдено.</p>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-5">
              {found.map((sheet) => (
                <WorksheetCard
                  key={sheet.id}
                  sheet={sheet}
                  groupId={activeGroupId}
                />
              ))}
              {foundVideos.map((video) => (
                <VideoCard key={video.id} video={video} onMessage={showMessage} />
              ))}
            </ul>
          )}
          {toast.key > 0 && <Toast key={toast.key} message={toast.message} />}
    </>
  );
};

const WorksheetCard = ({
  sheet,
  groupId,
}: {
  sheet: Worksheet;
  groupId?: string;
}) => {
  const first = sheet.pages[0];
  const lessonHref = (kind: LessonKind) =>
    `/teacher/groups/${groupId}/lessons/new?kind=${kind}&${WORKSHEET_QUERY}=${sheet.id}`;
  return (
    <li className="flex flex-col overflow-hidden rounded-card border-2 border-line bg-surface-card">
      <Link
        href={`/teacher/worksheets/${sheet.id}`}
        className="group flex flex-col focus-visible:outline-none focus-visible:shadow-focus"
      >
        <div className="relative aspect-[4/3] overflow-hidden border-b-2 border-line bg-surface-muted">
          {first && (
            <div
              className="absolute inset-x-0 top-0"
              style={{ aspectRatio: `${first.width} / ${first.height}` }}
            >
              <PageImage page={first} alt="" />
            </div>
          )}
        </div>
        <div className="px-4 pt-3">
          <p className="font-display text-lg leading-tight font-bold text-ink group-hover:underline">
            {sheet.title}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {[
              sheet.section && WORKSHEET_SECTIONS[sheet.section],
              sheet.level,
              sheet.topic,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </Link>
      <div className="mt-auto flex items-center gap-2 p-3">
        {groupId && (
          <>
            <ButtonLink
              href={lessonHref("lesson")}
              variant="secondary"
              className="flex-1 px-2 py-2 text-sm whitespace-nowrap"
            >
              <Presentation aria-hidden="true" className="size-4" />
              На урок
            </ButtonLink>
            <ButtonLink
              href={lessonHref("homework")}
              variant="secondary"
              className="flex-1 px-2 py-2 text-sm whitespace-nowrap"
            >
              <Backpack aria-hidden="true" className="size-4" />
              Додому
            </ButtonLink>
          </>
        )}
      </div>
    </li>
  );
};

export default WorksheetsPage;
