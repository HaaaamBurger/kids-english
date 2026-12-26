/** Raw JSON objects the frontend stores as they are (a group's settings, a lesson…). */
export type JsonObject = Record<string, unknown>;

export type SignInProvidersResponse = { google: boolean };

export type AccountResponse = {
  id: string;
  email: string | null;
  role: string;
  studentId: string | null;
};

export type GroupResponse = { id: string; data: JsonObject; createdAt: string };
export type StudentResponse = {
  id: string;
  groupId: string;
  name: string;
  avatar: unknown;
  joinedAt: string;
  linkToken: string;
};
export type LessonResponse = { id: string; groupId: string; data: JsonObject; createdAt: string };
export type LessonFeedbackResponse = {
  lessonId: string;
  groupId: string;
  data: JsonObject;
  createdAt: string;
};
export type StudentNoteResponse = {
  lessonId: string;
  studentId: string;
  text: string;
  scores: unknown;
  absence: string | null;
};
export type ChatMessageResponse = {
  id: string;
  studentId: string;
  groupId: string;
  author: string;
  text: string;
  sentAt: string;
  readAt: string | null;
};
export type ClassroomResponse = {
  groups: GroupResponse[];
  students: StudentResponse[];
  lessons: LessonResponse[];
  feedback: LessonFeedbackResponse[];
  notes: StudentNoteResponse[];
  messages: ChatMessageResponse[];
};

export type BookResponse = { id: string; data: JsonObject; createdAt: string };
export type UnitResponse = { unitId: string; data: JsonObject; updatedAt: string };
export type ContentResponse = {
  settings: JsonObject | null;
  books: BookResponse[];
  units: UnitResponse[];
};

export type CompletionResponse = {
  id: string;
  studentId: string;
  groupId: string;
  lessonId: string;
  data: JsonObject;
  finishedAt: string;
};
export type PracticeResponse = {
  id: string;
  studentId: string;
  groupId: string;
  data: JsonObject;
  finishedAt: string;
};
export type LegendaryResponse = {
  id: string;
  studentId: string;
  groupId: string;
  data: JsonObject;
  awardedAt: string;
};
export type PhotoSubmissionResponse = {
  id: string;
  lessonId: string;
  groupId: string;
  studentId: string;
  photoPaths: string[];
  teacherNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
};
export type GearStateResponse = { studentId: string; data: JsonObject; updatedAt: string };
export type ProgressResponse = {
  completions: CompletionResponse[];
  practices: PracticeResponse[];
  legendaries: LegendaryResponse[];
  photoSubmissions: PhotoSubmissionResponse[];
  gearStates: GearStateResponse[];
};

export type InviteResponse = { groupId: string; name: string; avatar: unknown };
export type JoinResponse = { groupId: string; studentId: string; linkToken: string };
export type ClaimResponse = { groupId: string; studentId: string };
export type LinkTokenResponse = { linkToken: string };

export type StoredFileResponse = { id: string; contentType: string; sizeBytes: number };
