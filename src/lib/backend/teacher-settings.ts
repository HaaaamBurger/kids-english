import type { TeacherState } from "../teacher-store";

/*
  Everything of the teacher's that is not its own table: kept as one JSON object per teacher.
  Only the teacher reads it, so children never see her dictionaries or library.
*/
export type TeacherSettings = Pick<
  TeacherState,
  | "grammarTemplates"
  | "hiddenBookIds"
  | "wordImages"
  | "topicCovers"
  | "dictionaries"
  | "worksheets"
  | "videos"
  | "listenings"
  | "notificationsSeenAt"
  | "dismissedNoticeIds"
  | "teacherNotes"
  | "teacherTasks"
  | "teacherName"
>;

export const settingsOf = (state: TeacherState): TeacherSettings => ({
  grammarTemplates: state.grammarTemplates,
  hiddenBookIds: state.hiddenBookIds,
  wordImages: state.wordImages,
  topicCovers: state.topicCovers ?? {},
  dictionaries: state.dictionaries,
  worksheets: state.worksheets,
  videos: state.videos,
  listenings: state.listenings ?? [],
  notificationsSeenAt: state.notificationsSeenAt,
  dismissedNoticeIds: state.dismissedNoticeIds ?? [],
  teacherNotes: state.teacherNotes ?? [],
  teacherTasks: state.teacherTasks ?? [],
  teacherName: state.teacherName ?? "",
});

const onlyStrings = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

export const readSettings = (raw: Partial<TeacherSettings> | null): TeacherSettings => ({
  grammarTemplates: raw?.grammarTemplates ?? [],
  hiddenBookIds: raw?.hiddenBookIds ?? [],
  wordImages: raw?.wordImages ?? {},
  topicCovers: raw?.topicCovers ?? {},
  dictionaries: raw?.dictionaries ?? {},
  worksheets: raw?.worksheets ?? [],
  videos: raw?.videos ?? [],
  listenings: raw?.listenings ?? [],
  notificationsSeenAt:
    typeof raw?.notificationsSeenAt === "string" ? raw.notificationsSeenAt : undefined,
  dismissedNoticeIds: onlyStrings(raw?.dismissedNoticeIds),
  teacherNotes: Array.isArray(raw?.teacherNotes) ? raw.teacherNotes : [],
  teacherTasks: Array.isArray(raw?.teacherTasks) ? raw.teacherTasks : [],
  teacherName: typeof raw?.teacherName === "string" ? raw.teacherName : "",
});
