"use client";

import {
  chatMessageWriter,
  feedbackWriter,
  groupWriter,
  lessonWriter,
  noteWriter,
  studentWriter,
} from "./classroom-writers";
import { bookWriter, settingsWriter, unitWriter } from "./content-writers";
import {
  completionWriter,
  gearWriter,
  legendaryWriter,
  photoSubmissionWriter,
  practiceWriter,
} from "./progress-writers";
import type { Writer } from "./writer";

export { saveOwnAvatar } from "./classroom-writers";
export type { Writer } from "./writer";

/** Parents before children: a student needs its group, a result needs its lesson. */
export const WRITERS: Writer<unknown>[] = [
  settingsWriter,
  groupWriter,
  studentWriter,
  lessonWriter,
  bookWriter,
  unitWriter,
  feedbackWriter,
  noteWriter,
  chatMessageWriter,
  completionWriter,
  practiceWriter,
  legendaryWriter,
  photoSubmissionWriter,
  gearWriter,
];
