"use client";

import { X } from "lucide-react";
import { useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { DEFAULT_AVATAR_ID } from "@/lib/catalog/avatars";
import {
  updateGroup,
  type Group,
  type GroupAvatarChoice,
} from "@/lib/teacher-store";
import { AvatarPicker } from "../../_components/avatar-picker";

type AvatarDialogProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  group: Group;
  onSaved: () => void;
};

/** Change the group picture right from the group page and save at once. */
export const AvatarDialog = ({
  dialogRef,
  group,
  onSaved,
}: AvatarDialogProps) => {
  const [avatar, setAvatar] = useState<GroupAvatarChoice>(
    group.avatar ?? { kind: "preset", id: DEFAULT_AVATAR_ID },
  );
  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="avatar-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto w-full max-w-3xl rounded-card bg-surface-card p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="relative flex flex-col gap-6 p-7">
        <button
          type="button"
          onClick={close}
          aria-label="Закрити"
          className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={2.5} />
        </button>
        <h2
          id="avatar-dialog-title"
          className="font-display text-2xl font-bold"
        >
          Фото групи
        </h2>
        <AvatarPicker value={avatar} onChange={setAvatar} />
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={close}>
            Скасувати
          </Button>
          <Button
            onClick={() => {
              updateGroup(group.id, { avatar });
              close();
              onSaved();
            }}
          >
            Зберегти фото
          </Button>
        </div>
      </div>
    </dialog>
  );
};
