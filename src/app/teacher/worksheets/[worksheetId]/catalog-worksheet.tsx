"use client";

import { Backpack, Presentation } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { WorksheetSheet } from "@/components/worksheet-sheet";
import { useTeacherState, type LessonKind } from "@/lib/teacher-store";
import { WORKSHEET_QUERY, WORKSHEET_SECTIONS, type Worksheet } from "@/lib/worksheets";

/** A ready worksheet from the catalog: try it as a child; beside it, what it is and where to send it. */
export const CatalogWorksheet = ({ sheet }: { sheet: Worksheet }) => {
  const { groups } = useTeacherState();
  const [groupId, setGroupId] = useState("");
  const activeGroupId = groupId || groups[0]?.id;
  const lessonHref = (kind: LessonKind) =>
    `/teacher/groups/${activeGroupId}/lessons/new?kind=${kind}&${WORKSHEET_QUERY}=${sheet.id}`;

  const about = (
    <Card className="flex flex-col gap-4 p-5">
      <p className="flex flex-wrap gap-1.5">
        {[sheet.section && WORKSHEET_SECTIONS[sheet.section], sheet.level]
          .filter(Boolean)
          .map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-800"
            >
              {tag}
            </span>
          ))}
      </p>
      {sheet.topic && <p className="font-bold text-ink">{sheet.topic}</p>}
      {sheet.description && <p className="text-ink-muted">{sheet.description}</p>}
      {groups.length > 1 && (
        <Select
          value={activeGroupId}
          onChange={(event) => setGroupId(event.target.value)}
          aria-label="Група"
        >
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </Select>
      )}
      {activeGroupId && (
        <div className="flex flex-col gap-2">
          <ButtonLink href={lessonHref("lesson")}>
            <Presentation aria-hidden="true" className="size-5" />
            На урок
          </ButtonLink>
          <ButtonLink href={lessonHref("homework")} variant="secondary">
            <Backpack aria-hidden="true" className="size-5" />
            Додому
          </ButtonLink>
        </div>
      )}
    </Card>
  );

  return (
    <WorksheetSheet
      title={sheet.title}
      pages={sheet.pages}
      values={{}}
      aside={about}
      compact
    />
  );
};
