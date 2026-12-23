import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { isTeacherRequest, TEACHER_ONLY_MESSAGE } from "@/lib/supabase-server";

/*
  «Мішелька» on the teacher's home: a short chat with the AI helper.
  Sent: the chat so far and a one-line summary of today (group names and times). Nothing about the children.
*/

const MODEL = "claude-opus-5-5";

const INSTRUCTIONS = `You are Мішелька, a cheerful pomeranian and the assistant of a Ukrainian teacher of English for children aged 8–11, inside her teaching app "Kids English".

Rules:
- Answer in Ukrainian, warmly and briefly: 1–4 short sentences, or a short list when she asks for ideas.
- Help with planning the day, lesson ideas, games, warm-ups, homework, words for a topic, and encouraging the children.
- When she shares her plans, help her order them and suggest one concrete next step.
- Do not invent facts about her groups or students beyond what the context says.
- This chat is text only: you cannot see files or photos, open the children's work, or change anything in the app. Never offer to; point her to the right place in the cabinet instead (group page, lessons, inbox).`;

const ChatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(30),
  today: z.string().max(500).optional(),
});

const errorResponse = (status: number, message: string) =>
  Response.json({ error: message }, { status });

export const POST = async (request: Request) => {
  if (!(await isTeacherRequest(request))) {
    return errorResponse(401, TEACHER_ONLY_MESSAGE);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return errorResponse(
      503,
      "Немає ключа ШІ. Додайте ANTHROPIC_API_KEY у файл .env.local і перезапустіть сервер.",
    );
  }
  const parsed = ChatRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success || parsed.data.messages[0]?.role !== "user") {
    return errorResponse(400, "Напишіть повідомлення Мішельці.");
  }
  const { messages, today } = parsed.data;

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: today ? `${INSTRUCTIONS}\n\nToday: ${today}` : INSTRUCTIONS,
      messages: messages.map(({ role, text }) => ({ role, content: text })),
    });
    const reply = response.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("\n")
      .trim();
    if (response.stop_reason === "refusal" || !reply) {
      return errorResponse(502, "Мішелька не змогла відповісти. Спробуйте інакше.");
    }
    console.info(
      `[mishelka-chat] ${response.usage.input_tokens} in / ${response.usage.output_tokens} out tokens`,
    );
    return Response.json({ reply });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return errorResponse(401, "Ключ ШІ не підходить. Перевірте ANTHROPIC_API_KEY у .env.local.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return errorResponse(429, "Мішелька зараз зайнята. Спробуйте за хвилину.");
    }
    if (error instanceof Anthropic.APIError) {
      return errorResponse(502, `Помилка ШІ (${error.status ?? "?"}). Спробуйте ще раз.`);
    }
    throw error;
  }
};
