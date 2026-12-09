"use client";

import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { useIsClient, useTeacherState } from "@/lib/teacher-store";
import { GroupCard } from "../_components/group-card";

const GroupsPage = () => {
  const { groups, lessons } = useTeacherState();
  const isClient = useIsClient();

  if (!isClient) return null;

  return (
    <>
      <PageHeader
        title="Мої групи"
        description="Усі ваші групи. Відкрийте групу, щоб побачити уроки, учнів і батьків."
        actions={
          <ButtonLink href="/teacher/groups/new" className="h-12 py-0">
            <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            Нова група
          </ButtonLink>
        }
      />
      {groups.length === 0 ? (
        <p className="rounded-card border-2 border-line bg-surface-card px-6 py-10 text-center text-ink-muted">
          Поки немає жодної групи. Створіть першу кнопкою вгорі.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-4">
          {groups.map((group, index) => (
            <li key={group.id}>
              <GroupCard
                group={group}
                index={index}
                lessons={lessons.filter(
                  (lesson) => lesson.groupId === group.id,
                )}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default GroupsPage;
