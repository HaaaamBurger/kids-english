import { STUDENT_AVATAR_PRESETS } from "@/lib/catalog/avatars";
import {
  anonymousUserFrom,
  getAdminSupabase,
  newLinkToken,
} from "@/lib/supabase-server";

/*
  A new child joins a group with the group's invite code: name + hero picture only.
  The device is tied to the new student and gets a personal link to keep for next time.
  An invite code never lets anyone in as an existing child: that needs their personal link.
*/

const NAME_MAX = 20;

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

const findGroup = async (code: string) => {
  const supabase = getAdminSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from("groups")
    .select("id, teacher_id, data")
    .ilike("data->>inviteCode", code)
    .maybeSingle();
  return data as {
    id: string;
    teacher_id: string;
    data: { name?: string; avatar?: unknown; studentCount?: number };
  } | null;
};

/** Group name and picture for the welcome screen. */
export const GET = async (request: Request) => {
  const code = new URL(request.url).searchParams.get("code")?.trim() ?? "";
  if (!code) return fail(400, "Немає коду групи");
  const group = await findGroup(code);
  if (!group) return fail(404, "Код не знайдено");
  return Response.json({
    groupId: group.id,
    name: group.data.name ?? "",
    avatar: group.data.avatar ?? null,
  });
};

export const POST = async (request: Request) => {
  const supabase = getAdminSupabase();
  if (!supabase) return fail(503, "База не підключена");
  const user = await anonymousUserFrom(request);
  if (!user) return fail(401, "Не вдалося увійти. Онови сторінку.");

  const body: unknown = await request.json().catch(() => null);
  const input =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const code = typeof input.code === "string" ? input.code.trim() : "";
  const name =
    typeof input.name === "string" ? input.name.trim().slice(0, NAME_MAX) : "";
  const avatarId = typeof input.avatarId === "string" ? input.avatarId : "";
  if (!code || !name) return fail(400, "Напиши, як тебе звати");
  if (!STUDENT_AVATAR_PRESETS.some((preset) => preset.id === avatarId))
    return fail(400, "Обери героя");

  const group = await findGroup(code);
  if (!group) return fail(404, "Код не знайдено");

  const { count } = await supabase
    .from("students")
    .select("id", { count: "exact", head: true })
    .eq("group_id", group.id);
  const limit = group.data.studentCount ?? 0;
  if (limit > 0 && (count ?? 0) >= limit) {
    return fail(
      409,
      "У групі вже всі місця зайняті. Попроси вчительку твоє особисте посилання.",
    );
  }

  const linkToken = newLinkToken();
  const { data: student, error } = await supabase
    .from("students")
    .insert({
      group_id: group.id,
      teacher_id: group.teacher_id,
      name,
      avatar: { kind: "preset", id: avatarId },
      link_token: linkToken,
    })
    .select("id")
    .single();
  if (error || !student)
    return fail(500, "Не вдалося додати тебе в групу. Спробуй ще раз.");

  const { error: deviceError } = await supabase
    .from("student_devices")
    .upsert({ auth_user_id: user.id, student_id: student.id });
  if (deviceError)
    return fail(500, "Не вдалося запам’ятати цей пристрій. Спробуй ще раз.");

  return Response.json({ groupId: group.id, studentId: student.id, linkToken });
};
