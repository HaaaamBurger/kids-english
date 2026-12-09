"use client";

import {
  ChevronRight,
  Languages,
  Lightbulb,
  Link2,
  ListOrdered,
  MessagesSquare,
  Target,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import { unitGrammars, type UnitContent } from "@/lib/teacher-store";

const UNIT_TONES = [
  "bg-brand-100",
  "bg-lime-200",
  "bg-pink-100",
  "bg-sky-100",
  "bg-mint-100",
  "bg-peach-100",
];

type UnitCardProps = {
  unitId: string;
  unitTitle: string;
  content?: UnitContent;
  index: number;
};

export const UnitCard = ({
  unitId,
  unitTitle,
  content,
  index,
}: UnitCardProps) => {
  const grammarTitles = unitGrammars(content)
    .map((block) => block.title)
    .filter(Boolean);
  const filled = Boolean(
    content &&
    (content.vocabulary.length > 0 ||
      grammarTitles.length > 0 ||
      content.phrases?.length ||
      content.sections?.length),
  );

  return (
    <Link
      href={`/teacher/units/${unitId}`}
      className="flex h-full flex-col gap-4 rounded-card border-2 border-line bg-surface-card p-5 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-line-strong focus-visible:outline-none focus-visible:shadow-focus"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-ink",
            UNIT_TONES[index % UNIT_TONES.length],
          )}
        >
          {index === 0 ? "★" : index}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-bold text-ink">
            {unitTitle}
          </h2>
          <p
            className={cn(
              "truncate text-sm font-semibold",
              content?.topic ? "text-ink-muted" : "text-ink-subtle",
            )}
          >
            {content?.topic || "Тема ще не вказана"}
          </p>
        </div>
        <ChevronRight
          aria-hidden="true"
          className="mt-1 size-5 shrink-0 text-ink-subtle"
        />
      </div>

      {filled && content ? (
        <ul className="mt-auto flex flex-wrap gap-2 text-sm font-semibold text-ink-muted">
          <li className="flex items-center gap-1.5">
            <Languages
              aria-hidden="true"
              className="size-4 text-brand-600"
              strokeWidth={2.25}
            />
            {content.vocabulary.length}{" "}
            {plural(content.vocabulary.length, "слово", "слова", "слів")}
          </li>
          {grammarTitles.length > 0 && (
            <li className="flex min-w-0 items-center gap-1.5">
              <Lightbulb
                aria-hidden="true"
                className="size-4 shrink-0 text-lime-700"
                strokeWidth={2.25}
              />
              <span className="truncate">{grammarTitles.join(" · ")}</span>
            </li>
          )}
          {(content.phrases?.length ?? 0) > 0 && (
            <li className="flex items-center gap-1.5">
              <MessagesSquare
                aria-hidden="true"
                className="size-4 text-sky-700"
                strokeWidth={2.25}
              />
              {content.phrases?.length}{" "}
              {plural(content.phrases?.length ?? 0, "фраза", "фрази", "фраз")}
            </li>
          )}
          {(content.goals?.length ?? 0) > 0 && (
            <li className="flex items-center gap-1.5">
              <Target
                aria-hidden="true"
                className="size-4 text-peach-700"
                strokeWidth={2.25}
              />
              {content.goals?.length}{" "}
              {plural(content.goals?.length ?? 0, "ціль", "цілі", "цілей")}
            </li>
          )}
          {(content.sections?.length ?? 0) > 0 && (
            <li className="flex items-center gap-1.5">
              <ListOrdered
                aria-hidden="true"
                className="size-4 text-sky-700"
                strokeWidth={2.25}
              />
              {content.sections?.map((section) => section.code).join(" · ")}
            </li>
          )}
          {content.materials.length > 0 && (
            <li className="flex items-center gap-1.5">
              <Link2
                aria-hidden="true"
                className="size-4 text-pink-700"
                strokeWidth={2.25}
              />
              {content.materials.length}
            </li>
          )}
        </ul>
      ) : (
        <div className="mt-auto">
          <Badge>Заповнити</Badge>
        </div>
      )}
    </Link>
  );
};
