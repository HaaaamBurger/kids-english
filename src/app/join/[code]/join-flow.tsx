"use client";

import { ArrowRight, UserPlus } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { WorldBackdrop } from "@/components/world-backdrop";
import { STUDENT_AVATAR_PRESETS as STUDENT_AVATARS } from "@/lib/catalog/avatars";
import { cn } from "@/lib/cn";
import { readStudentSession, writeStudentSession } from "@/lib/student-session";
import {
  addStudent,
  useIsClient,
  useTeacherState,
  type GroupAvatarChoice,
} from "@/lib/teacher-store";

const NAME_MAX = 20;

export const JoinFlow = () => {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const { groups, students } = useTeacherState();
  const isClient = useIsClient();
  const [step, setStep] = useState<"pick" | "new">("pick");
  const [name, setName] = useState("");
  const [avatarId, setAvatarId] = useState(
    STUDENT_AVATARS[0]?.id ?? "block-kubik",
  );
  const [error, setError] = useState<string>();

  if (!isClient) return null;

  const group = groups.find(
    (item) => item.inviteCode.toUpperCase() === code.toUpperCase(),
  );

  if (!group) {
    return (
      <Screen>
        <h1 className="font-display text-3xl font-bold text-ink">
          Код не знайдено 🤔
        </h1>
        <p className="mt-2 text-lg text-ink-muted">
          Перевір посилання від вчительки або попроси надіслати його ще раз.
        </p>
      </Screen>
    );
  }

  const groupStudents = students.filter(
    (student) => student.groupId === group.id,
  );
  const lastStudentId = readStudentSession(group.id);
  const enter = (studentId: string) => {
    writeStudentSession(group.id, studentId);
    router.push(`/play/${group.id}`);
  };

  const join = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Напиши, як тебе звати");
      document.getElementById("student-name")?.focus();
      return;
    }
    const avatar: GroupAvatarChoice = { kind: "preset", id: avatarId };
    const student = addStudent({ groupId: group.id, name: trimmed, avatar });
    enter(student.id);
  };

  if (step === "new" || groupStudents.length === 0) {
    return (
      <Screen>
        <form onSubmit={join} noValidate className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <GroupAvatar avatar={group.avatar} size="lg" />
            <div>
              <p className="text-lg font-bold text-ink-muted">
                Ласкаво просимо у світ
              </p>
              <h1 className="font-display text-3xl font-bold text-ink">
                {group.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="student-name"
              className="font-display text-2xl font-bold text-ink"
            >
              Як тебе звати?
            </label>
            <input
              id="student-name"
              value={name}
              maxLength={NAME_MAX}
              onChange={(event) => {
                setName(event.target.value);
                setError(undefined);
              }}
              placeholder="Тільки ім’я або нікнейм"
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "student-name-error" : undefined}
              className="w-full rounded-[20px] border-4 border-brand-200 bg-surface-card px-5 py-4 font-display text-2xl font-bold text-ink placeholder:text-ink-subtle/70 focus:border-brand-500 focus:shadow-focus focus:outline-none aria-invalid:border-ink-danger"
            />
            {error && (
              <p
                id="student-name-error"
                className="text-lg font-bold text-ink-danger"
              >
                {error}
              </p>
            )}
          </div>

          <fieldset>
            <legend className="mb-3 font-display text-2xl font-bold text-ink">
              Обери себе
            </legend>
            <div className="grid grid-cols-7 gap-3">
              {STUDENT_AVATARS.map((preset) => (
                <label
                  key={preset.id}
                  title={preset.label}
                  className={cn(
                    "flex cursor-pointer flex-col items-center rounded-[22px] border-4 p-1 transition-transform hover:scale-105 has-focus-visible:shadow-focus",
                    avatarId === preset.id
                      ? "border-brand-600 bg-brand-50"
                      : "border-transparent",
                  )}
                >
                  <input
                    type="radio"
                    name="student-avatar"
                    checked={avatarId === preset.id}
                    onChange={() => setAvatarId(preset.id)}
                    className="sr-only"
                  />
                  <span className="sr-only">{preset.label}</span>
                  <GroupAvatar
                    avatar={{ kind: "preset", id: preset.id }}
                    size="md"
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-3 self-center rounded-full bg-brand-600 px-10 py-5 font-display text-2xl font-bold text-white transition-transform hover:scale-105 hover:bg-brand-700 focus-visible:outline-none focus-visible:shadow-focus active:scale-95"
          >
            Увійти у світ
            <ArrowRight
              aria-hidden="true"
              className="size-7"
              strokeWidth={2.5}
            />
          </button>
          {groupStudents.length > 0 && (
            <button
              type="button"
              onClick={() => setStep("pick")}
              className="self-center text-lg font-bold text-ink-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
            >
              Я вже був(ла) тут
            </button>
          )}
        </form>
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="flex flex-col items-center gap-6 text-center">
        <GroupAvatar avatar={group.avatar} size="lg" />
        <h1 className="font-display text-3xl font-bold text-ink">
          Привіт! Хто ти?
        </h1>
        <ul className="flex flex-wrap justify-center gap-4">
          {groupStudents.map((student) => (
            <li key={student.id}>
              <button
                type="button"
                onClick={() => enter(student.id)}
                className={cn(
                  "flex w-32 flex-col items-center gap-2 rounded-[24px] border-4 bg-surface-card p-3 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus active:scale-95",
                  student.id === lastStudentId
                    ? "border-brand-500"
                    : "border-line",
                )}
              >
                <GroupAvatar avatar={student.avatar} size="lg" />
                <span className="font-display text-xl font-bold text-ink">
                  {student.name}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setStep("new")}
              className="flex h-full w-32 flex-col items-center justify-center gap-2 rounded-[24px] border-4 border-dashed border-line-control bg-surface-card/80 p-3 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:shadow-focus"
            >
              <UserPlus
                aria-hidden="true"
                className="size-10 text-brand-600"
                strokeWidth={2}
              />
              <span className="font-display text-lg font-bold text-ink">
                Я новенький
              </span>
            </button>
          </li>
        </ul>
      </div>
    </Screen>
  );
};

const Screen = ({ children }: { children: React.ReactNode }) => (
  <main className="flex min-h-screen items-center justify-center p-6">
    <WorldBackdrop />
    <div className="w-full max-w-3xl rounded-[36px] bg-surface-card/95 p-8">
      {children}
    </div>
  </main>
);
