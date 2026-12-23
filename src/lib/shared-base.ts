"use client";

import { loadPhoto, savePhoto } from "./photo-store";
import type { FoundVideo, TeacherVideo } from "./videos";

/*
  The shared base (videos other teachers published) and uploaded video and sound files.
  Files go through the photo store (the backend's file storage when it is on). Until the backend
  has the shared base nothing is published: the library shows only the teacher's own videos.
*/

export const storeVideoFile = async (
  file: File,
): Promise<Pick<TeacherVideo, "url" | "fileId">> => ({ fileId: await savePhoto(file) });

export const storeAudioFile = async (file: File): Promise<{ url?: string; fileId?: string }> => ({
  fileId: await savePhoto(file),
});

/** A playable address: the link itself, or the file from this browser's storage. */
export const videoSource = async (video: Pick<TeacherVideo, "url" | "fileId">) => {
  if (video.url) return video.url;
  const blob = video.fileId ? await loadPhoto(video.fileId) : undefined;
  return blob ? URL.createObjectURL(blob) : null;
};

/** Publishing waits for the backend's shared base; the mark on the video is kept meanwhile. */
export const publishVideo = async () => undefined;

export const unpublishVideo = async () => undefined;

/** Videos other teachers published: none until the backend has the shared base. */
export const loadSharedVideos = async (): Promise<FoundVideo[]> => [];
