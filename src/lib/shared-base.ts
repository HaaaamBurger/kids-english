"use client";

import { loadPhoto, savePhoto } from "./photo-store";
import { getSupabase } from "./supabase";
import { LEVELS, type Level } from "./catalog/levels";
import type { FoundVideo, TeacherVideo } from "./videos";
import { isWorksheetSection } from "./worksheets";

/*
  The shared base in Supabase (table shared_materials, migration 0006): every teacher reads it,
  each one adds and removes only her own. Without the database it is this browser only.
*/

const TABLE = "shared_materials";
const BUCKET = "videos";
const AUDIO_BUCKET = "audio";

const signedInTeacherId = async () => {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  return user && !user.is_anonymous ? user.id : null;
};

/** With the database the file goes to the public bucket; otherwise into this browser. */
export const storeVideoFile = async (
  file: File,
  videoId: string,
): Promise<Pick<TeacherVideo, "url" | "fileId">> => {
  const supabase = getSupabase();
  const teacherId = await signedInTeacherId();
  if (!supabase || !teacherId) return { fileId: await savePhoto(file) };
  const extension = file.name.split(".").pop()?.toLowerCase() || "mp4";
  const path = `${teacherId}/${videoId}.${extension}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw error;
  return { url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
};

/** With the database the sound goes to the public "audio" bucket, so children's devices can play it; otherwise into this browser. */
export const storeAudioFile = async (file: File): Promise<{ url?: string; fileId?: string }> => {
  const supabase = getSupabase();
  const teacherId = await signedInTeacherId();
  if (!supabase || !teacherId) return { fileId: await savePhoto(file) };
  const extension = file.name.split(".").pop()?.toLowerCase() || "mp3";
  const path = `${teacherId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(AUDIO_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return { url: supabase.storage.from(AUDIO_BUCKET).getPublicUrl(path).data.publicUrl };
};

/** A playable address: the link itself, or the file from this browser's storage. */
export const videoSource = async (video: Pick<TeacherVideo, "url" | "fileId">) => {
  if (video.url) return video.url;
  const blob = video.fileId ? await loadPhoto(video.fileId) : undefined;
  return blob ? URL.createObjectURL(blob) : null;
};

/** Puts the video into the shared base. Without the database only the mark is kept. */
export const publishVideo = async (video: TeacherVideo) => {
  const supabase = getSupabase();
  if (!supabase || !(await signedInTeacherId())) return;
  const { error } = await supabase.from(TABLE).upsert({
    id: video.id,
    kind: "video",
    title: video.title,
    topic: video.topic,
    level: video.level ?? null,
    section: video.section ?? null,
    data: { url: video.url ?? null },
  });
  if (error) throw error;
};

export const unpublishVideo = async (videoId: string) => {
  const supabase = getSupabase();
  if (!supabase || !(await signedInTeacherId())) return;
  const { error } = await supabase.from(TABLE).delete().eq("id", videoId);
  if (error) throw error;
};

const isLevel = (value: string): value is Level =>
  (LEVELS as readonly string[]).includes(value);

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Videos other teachers published. Empty without the database or before migration 0006. */
export const loadSharedVideos = async (): Promise<FoundVideo[]> => {
  const supabase = getSupabase();
  const teacherId = await signedInTeacherId();
  if (!supabase || !teacherId) return [];
  const { data, error } = await supabase
    .from(TABLE)
    .select("id, teacher_id, title, topic, level, section, data, published_at")
    .eq("kind", "video")
    .neq("teacher_id", teacherId)
    .order("published_at", { ascending: false })
    .limit(500);
  if (error || !data) return [];
  return data.map((row) => {
    const level = text(row.level);
    const section = text(row.section);
    const url = text((row.data as { url?: unknown } | null)?.url);
    return {
      id: text(row.id),
      title: text(row.title),
      topic: text(row.topic),
      level: isLevel(level) ? level : undefined,
      section: isWorksheetSection(section) ? section : undefined,
      url: url || undefined,
      publishedAt: text(row.published_at),
      mine: false,
    };
  });
};
