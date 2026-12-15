"use client";

import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import {
  removeGroup,
  updateGroup,
  useIsClient,
  useTeacherState,
} from "@/lib/teacher-store";
import { GroupForm } from "../../_components/group-form";
import { DeleteGroupCard } from "./delete-group-card";

export const EditGroupForm = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const router = useRouter();
  const { groups, lessons } = useTeacherState();
  const isClient = useIsClient();
  const group = groups.find((item) => item.id === groupId);

  if (!isClient) return null;
  if (!group)
    return (
      <PageHeader
        title="Групу не знайдено"
        back={{ href: "/teacher", label: "Головна" }}
      />
    );

  return (
    <>
      <GroupForm
        title="Налаштування групи"
        description="Зміни побачать усі, хто має посилання групи."
        back={{ href: `/teacher/groups/${group.id}`, label: group.name }}
        submitLabel="Зберегти зміни"
        initial={group}
        onSubmit={(values) => {
          updateGroup(group.id, values);
          router.push(`/teacher/groups/${group.id}`);
        }}
      />
      <div className="mx-auto w-full max-w-4xl">
      <DeleteGroupCard
        groupName={group.name}
        lessonCount={
          lessons.filter((lesson) => lesson.groupId === group.id).length
        }
        onDelete={() => {
          router.push("/teacher");
          removeGroup(group.id);
        }}
      />
      </div>
    </>
  );
};
