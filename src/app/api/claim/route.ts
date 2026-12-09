import { anonymousUserFrom, getAdminSupabase } from "@/lib/supabase-server";

/*
  A child opens their personal link (/s/<token>) on a device: the device's anonymous sign-in
  is tied to that student, and from then on the database shows it only that child's world.
*/

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

export const POST = async (request: Request) => {
  const supabase = getAdminSupabase();
  if (!supabase) return fail(503, "База не підключена");
  const user = await anonymousUserFrom(request);
  if (!user) return fail(401, "Не вдалося увійти. Онови сторінку.");

  const body: unknown = await request.json().catch(() => null);
  const token =
    body &&
    typeof body === "object" &&
    "token" in body &&
    typeof body.token === "string"
      ? body.token.trim()
      : "";
  if (token.length < 16)
    return fail(400, "Посилання неповне. Скопіюй його ще раз.");

  const { data: student } = await supabase
    .from("students")
    .select("id, group_id")
    .eq("link_token", token)
    .maybeSingle();
  if (!student)
    return fail(404, "Це посилання вже не працює. Попроси у вчительки нове.");

  const { error } = await supabase
    .from("student_devices")
    .upsert({ auth_user_id: user.id, student_id: student.id });
  if (error)
    return fail(500, "Не вдалося запам’ятати цей пристрій. Спробуй ще раз.");

  return Response.json({ groupId: student.group_id, studentId: student.id });
};
