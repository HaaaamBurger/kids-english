"use client";

import { useRouter } from "next/navigation";
import { addGroup } from "@/lib/teacher-store";
import { GroupForm } from "../_components/group-form";

const NewGroupPage = () => {
  const router = useRouter();

  return (
    <GroupForm
      title="Нова група"
      description="Після створення ви отримаєте посилання для учнів."
      back={{ href: "/teacher", label: "Головна" }}
      submitLabel="Створити групу"
      onSubmit={(values) => {
        const group = addGroup(values);
        router.push(`/teacher/groups/${group.id}`);
      }}
    />
  );
};

export default NewGroupPage;
