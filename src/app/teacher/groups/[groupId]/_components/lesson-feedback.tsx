"use client";

import { Pencil, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { GroupAvatar } from "@/components/group-avatar";
import { Button } from "@/components/ui/button";
import { skillsOfGames } from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import type { Skill, SkillStars } from "@/lib/skills";
import { activeCollection, LESSON_LEGENDARY_CHANCE } from "@/lib/legendaries";
import {
  addLessonFeedback,
  updateLessonFeedback,
  useTeacherState,
  type Lesson,
  type LessonFeedback,
  type LessonMood,
  type Student,
} from "@/lib/teacher-store";
import type { Absence } from "@/lib/attendance";
import {
  AbsenceChip,
  AttendancePicker,
  hasStars,
  LessonSkillsPicker,
  starsForSkills,
  StarsSummary,
  StudentStars,
} from "./lesson-grades";

const MOODS: { mood: LessonMood; icon: string; label: string }[] = [
  { mood: "super", icon: "😍", label: "Супер" },
  { mood: "good", icon: "🙂", label: "Добре" },
  { mood: "hard", icon: "😓", label: "Було важко" },
];

const FEEDBACK_MAX = 300;
const NOTE_MAX = 200;

const TEXTAREA =
  "rounded-[14px] border-2 border-line-control bg-surface-card px-3 py-2 text-sm text-ink focus:border-brand-500 focus:shadow-focus focus:outline-none";

/**
 * After a class lesson the teacher notes how it went, for the group and for each child.
 * "Super" gives a chance of a legendary, and when it drops, every child gets one at once.
 */
export const LessonFeedbackBlock = ({ lesson }: { lesson: Lesson }) => {
  const { feedback, students } = useTeacherState();
  const saved = feedback.find((item) => item.lessonId === lesson.id);
  const groupStudents = students.filter(
    (student) => student.groupId === lesson.groupId,
  );
  const [open, setOpen] = useState(false);

  if (open) {
    return (
      <FeedbackForm
        lesson={lesson}
        saved={saved}
        students={groupStudents}
        onDone={() => setOpen(false)}
      />
    );
  }

  if (saved) {
    return (
      <SavedFeedback
        saved={saved}
        students={groupStudents}
        onEdit={() => setOpen(true)}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-line-control px-4 py-3 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <Sparkles aria-hidden="true" className="size-4" strokeWidth={2.25} />
      Як пройшов урок? Оцінити учнів і залишити відгук
    </button>
  );
};

type SavedFeedbackProps = {
  saved: LessonFeedback;
  students: Student[];
  onEdit: () => void;
};

const SavedFeedback = ({ saved, students, onEdit }: SavedFeedbackProps) => {
  const savedMood = MOODS.find((item) => item.mood === saved.mood);
  const graded = students.flatMap((student) => {
    const note = saved.studentNotes?.find(
      (item) => item.studentId === student.id,
    );
    if (!note || (!note.text && !hasStars(note.scores) && !note.absence))
      return [];
    return [
      { student, note: note.text, stars: note.scores, absence: note.absence },
    ];
  });
  return (
    <div className="flex flex-col gap-2 rounded-[16px] bg-surface-muted px-4 py-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-ink">
          Відгук: <span aria-hidden="true">{savedMood?.icon}</span>{" "}
          {savedMood?.label}
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Pencil aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
          Змінити
        </button>
      </div>
      {saved.text && <p className="text-ink">{saved.text}</p>}
      {graded.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {graded.map(({ student, note, stars, absence }) => (
            <li
              key={student.id}
              className="flex items-start gap-2 rounded-[12px] bg-surface-card px-3 py-2"
            >
              <GroupAvatar
                avatar={student.avatar}
                size="sm"
                className="size-7 rounded-lg"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-bold text-ink">{student.name}</p>
                {absence && <AbsenceChip absence={absence} />}
                {hasStars(stars) && <StarsSummary stars={stars ?? {}} />}
                {note && <p className="text-ink">{note}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p
        role="status"
        className={cn(
          "font-bold",
          saved.legendaryDropped ? "text-gold-800" : "text-ink-muted",
        )}
      >
        {saved.legendaryDropped
          ? "✨ Випала легендарка! Усі учні групи її отримали й побачать, коли зайдуть у світ."
          : saved.mood === "super"
            ? "Цього разу легендарка не випала. Наступний «Супер» — новий шанс."
            : "Легендарка випадає лише після «Супер»."}
      </p>
    </div>
  );
};

type FeedbackFormProps = {
  lesson: Lesson;
  saved?: LessonFeedback;
  students: Student[];
  onDone: () => void;
};

const FeedbackForm = ({
  lesson,
  saved,
  students,
  onDone,
}: FeedbackFormProps) => {
  const [mood, setMood] = useState<LessonMood>(saved?.mood ?? "super");
  const [text, setText] = useState(saved?.text ?? "");
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (saved?.studentNotes ?? []).map((note) => [note.studentId, note.text]),
    ),
  );
  const [skills, setSkills] = useState<Skill[]>(
    () => saved?.skills ?? skillsOfGames(lesson.gameIds),
  );
  const [stars, setStars] = useState<Record<string, SkillStars>>(() =>
    Object.fromEntries(
      (saved?.studentNotes ?? []).map((note) => [
        note.studentId,
        note.scores ?? {},
      ]),
    ),
  );
  const [absences, setAbsences] = useState<Record<string, Absence | undefined>>(
    () =>
      Object.fromEntries(
        (saved?.studentNotes ?? []).map((note) => [
          note.studentId,
          note.absence,
        ]),
      ),
  );
  const season = activeCollection();

  const save = (event: FormEvent) => {
    event.preventDefault();
    const studentNotes = students
      .map((student) => {
        const absence = absences[student.id];
        return {
          studentId: student.id,
          text: (notes[student.id] ?? "").trim(),
          scores: absence ? {} : starsForSkills(stars[student.id], skills),
          absence,
        };
      })
      .filter((note) => note.text || hasStars(note.scores) || note.absence);
    const changes = { mood, text: text.trim(), studentNotes, skills };

    if (saved) updateLessonFeedback(lesson.id, changes);
    else
      addLessonFeedback({
        ...changes,
        lessonId: lesson.id,
        groupId: lesson.groupId,
      });
    onDone();
  };

  return (
    <form
      onSubmit={save}
      className="flex flex-col gap-3 rounded-[16px] bg-surface-muted p-4"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-ink">
          Як пройшов урок?
        </legend>
        <div className="flex gap-2">
          {MOODS.map((item) => (
            <label
              key={item.mood}
              className={cn(
                "flex cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-bold has-focus-visible:shadow-focus",
                mood === item.mood
                  ? "border-brand-600 bg-brand-50 text-ink"
                  : "border-line-control bg-surface-card text-ink",
              )}
            >
              <input
                type="radio"
                name={`mood-${lesson.id}`}
                checked={mood === item.mood}
                onChange={() => setMood(item.mood)}
                className="sr-only"
              />
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <LessonSkillsPicker
        name={`skills-${lesson.id}`}
        chosen={skills}
        onChange={setSkills}
      />
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold text-ink">
          Відгук групі (побачать усі діти й батьки)
        </span>
        <textarea
          value={text}
          maxLength={FEEDBACK_MAX}
          rows={2}
          onChange={(event) => setText(event.target.value)}
          placeholder="Наприклад: Ви сьогодні чудово описували кімнати!"
          className={TEXTAREA}
        />
      </label>
      {students.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-bold text-ink">
            Кожному учню окремо (оцінки й відгук побачить лише ця дитина та її
            батьки)
          </legend>
          {students.map((student) => (
            <div
              key={student.id}
              className="flex items-start gap-3 rounded-[14px] bg-surface-card p-3"
            >
              <GroupAvatar avatar={student.avatar} size="sm" className="mt-1" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="text-sm font-bold text-ink">
                  {student.name}
                </span>
                <AttendancePicker
                  name={`attendance-${lesson.id}-${student.id}`}
                  studentName={student.name}
                  absence={absences[student.id]}
                  onChange={(next) =>
                    setAbsences({ ...absences, [student.id]: next })
                  }
                />
                {skills.length > 0 && !absences[student.id] && (
                  <StudentStars
                    studentName={student.name}
                    skills={skills}
                    stars={stars[student.id] ?? {}}
                    onChange={(next) =>
                      setStars({ ...stars, [student.id]: next })
                    }
                  />
                )}
                <textarea
                  aria-label={`Відгук для ${student.name}`}
                  value={notes[student.id] ?? ""}
                  maxLength={NOTE_MAX}
                  rows={2}
                  onChange={(event) =>
                    setNotes({ ...notes, [student.id]: event.target.value })
                  }
                  placeholder="Що вдалося, що ще потренувати"
                  className={TEXTAREA}
                />
              </div>
            </div>
          ))}
        </fieldset>
      )}
      {!saved && mood === "super" && season && (
        <p className="text-sm text-ink-muted">
          ✨ З шансом {Math.round(LESSON_LEGENDARY_CHANCE * 100)}% випаде
          легендарка з колекції «{season.name}», і тоді одразу всім учням групи.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="px-5 py-2 text-base">
          Зберегти відгук
        </Button>
        <Button
          variant="secondary"
          className="px-5 py-2 text-base"
          onClick={onDone}
        >
          Скасувати
        </Button>
      </div>
    </form>
  );
};
