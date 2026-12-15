"use client";

import { Backpack, Presentation } from "lucide-react";
import Link from "next/link";
import { GroupAvatar } from "@/components/group-avatar";
import { PixelSticker } from "@/components/pixel-sticker";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { findGame } from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import { findLegendary } from "@/lib/legendaries";
import { findSticker, isPassed } from "@/lib/stickers";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import { ParentChats } from "./parent-chats";
import { PhotoInbox } from "./photo-inbox";
import { TeacherNotices } from "./teacher-notices";

const timeFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

const InboxPage = () => {
  const { completions, students, lessons, groups, legendaries } =
    useTeacherState();
  const isClient = useIsClient();

  if (!isClient) return null;

  const items = completions.toSorted((a, b) =>
    b.finishedAt.localeCompare(a.finishedAt),
  );

  return (
    <>
      <PageHeader
        title="Вхідні"
        description="Відповіді учнів: фото письмових домашніх, хто що пройшов, скільки правильно з першого разу і в яких словах помилявся."
      />
      <ParentChats />
      <TeacherNotices />
      <PhotoInbox />
      {items.length === 0 ? (
        <div className="rounded-card border-2 border-line bg-surface-card px-8 py-14 text-center">
          <h2 className="font-display text-2xl font-bold text-ink">
            Поки порожньо
          </h2>
          <p className="mx-auto mt-2 max-w-md text-ink-muted">
            Відповіді з’являться, коли учні пройдуть урок чи домашнє у своєму
            світі за посиланням групи.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((completion) => {
            const student = students.find(
              (item) => item.id === completion.studentId,
            );
            const lesson = lessons.find(
              (item) => item.id === completion.lessonId,
            );
            const group = groups.find((item) => item.id === completion.groupId);
            const sticker = findSticker(completion.stickerId);
            const legendary = legendaries.find(
              (award) =>
                award.studentId === completion.studentId &&
                award.lessonId === completion.lessonId,
            );
            const mistakes = [
              ...new Set(
                completion.results.flatMap((result) => result.mistakes),
              ),
            ];
            const isHomework = lesson?.kind === "homework";
            return (
              <li key={completion.id}>
                <article className="flex gap-4 rounded-card border-2 border-line bg-surface-card p-5">
                  <GroupAvatar avatar={student?.avatar} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink-muted">
                      <span className="font-bold text-ink">
                        {student?.name ?? "Учень"}
                      </span>{" "}
                      пройшов(ла){" "}
                      <span className="inline-flex items-center gap-1 font-bold text-ink">
                        {isHomework ? (
                          <Backpack
                            aria-hidden="true"
                            className="size-4 text-lime-700"
                            strokeWidth={2.25}
                          />
                        ) : (
                          <Presentation
                            aria-hidden="true"
                            className="size-4 text-brand-700"
                            strokeWidth={2.25}
                          />
                        )}
                        {isHomework ? "домашнє" : "урок"} «
                        {lesson?.topic ?? "—"}»
                      </span>
                      {group && (
                        <>
                          {" · "}
                          <Link
                            href={`/teacher/groups/${group.id}`}
                            className="font-bold text-ink-brand hover:underline"
                          >
                            {group.name}
                          </Link>
                        </>
                      )}
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {completion.results.map((result, index) => (
                        <li
                          key={`${result.gameId}-${index}`}
                          className={cn(
                            "rounded-full px-3 py-1 text-sm font-bold",
                            result.correct === result.total
                              ? "bg-lime-200 text-lime-700"
                              : "bg-surface-muted text-ink",
                          )}
                        >
                          {findGame(result.gameId)?.title}: {result.correct} з{" "}
                          {result.total}
                        </li>
                      ))}
                    </ul>
                    {legendary && (
                      <p className="mt-2 inline-flex rounded-full bg-gold-100 px-3 py-1 text-sm font-bold text-gold-800">
                        ✨ Легендарка «
                        {findLegendary(legendary.legendaryId)?.item.en}» за
                        домашнє за 2 дні
                      </p>
                    )}
                    {mistakes.length > 0 && (
                      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
                        Помилявся(лась):
                        {mistakes.map((word) => (
                          <Badge key={word} tone="peach">
                            {word}
                          </Badge>
                        ))}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right text-sm text-ink-muted">
                    <p>
                      {timeFormatter.format(new Date(completion.finishedAt))}
                    </p>
                    {!isPassed(completion) && (
                      <p className="mt-1 font-bold text-ink">
                        Без скарбу, ще спробує
                      </p>
                    )}
                    {sticker && (
                      <p className="mt-1 flex items-center justify-end gap-1.5">
                        <PixelSticker sticker={sticker} className="size-8" />
                        <span className="sr-only">
                          Отримав(ла) скарб «{sticker.en}»
                        </span>
                      </p>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

export default InboxPage;
