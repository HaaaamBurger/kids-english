import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { isTeacherRequest, TEACHER_ONLY_MESSAGE } from "@/lib/supabase-server";
import {
  WordGroupsRequestSchema,
  WordGroupsSchema,
} from "@/lib/word-groups-schema";

/*
  «Розкласти за темами з ШІ»: one Claude Haiku call that sorts a lesson's words into topics.
  The key stays on the server. Only the words are sent; the teacher checks the topics in the form.
*/

const MODEL = "claude-haiku-5-5";

const INSTRUCTIONS = `A Ukrainian teacher of English has one long list of words for a lesson with children aged 9–10. Sort the words into topics so she can play a game with one topic at a time.

Rules:
- 3 to 10 topics, usually 4–15 words each. Group by meaning as a coursebook would: places in town, transport, jobs, school subjects, feelings, food, containers (a bottle of…), and so on.
- title: a short topic name in Ukrainian, e.g. "Транспорт", "Професії", "Місця в місті".
- terms: copy each English word exactly as given (same spelling and case), only the part before " — ".
- Every word goes into exactly one topic. Do not add, translate or change words.`;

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
  const parsed = WordGroupsRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return errorResponse(400, "Потрібно щонайменше 2 слова.");
  }

  const client = new Anthropic();
  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      output_config: {
        effort: "low",
        format: zodOutputFormat(WordGroupsSchema),
      },
      system: INSTRUCTIONS,
      messages: [{ role: "user", content: parsed.data.words.join("\n") }],
    });
    if (response.stop_reason === "max_tokens") {
      return errorResponse(422, "ШІ не встиг дописати теми. Спробуйте ще раз.");
    }
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return errorResponse(
        502,
        "ШІ не зміг розкласти слова. Спробуйте ще раз або розкладіть вручну.",
      );
    }
    console.info(
      `[word-groups] ${parsed.data.words.length} words → ${response.parsed_output.groups.length} topics, ` +
        `${response.usage.input_tokens} in / ${response.usage.output_tokens} out tokens`,
    );
    return Response.json({
      groups: response.parsed_output.groups,
      usage: {
        input: response.usage.input_tokens,
        output: response.usage.output_tokens,
      },
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return errorResponse(
        401,
        "Ключ ШІ не підходить. Перевірте ANTHROPIC_API_KEY у .env.local.",
      );
    }
    if (error instanceof Anthropic.RateLimitError) {
      return errorResponse(
        429,
        "ШІ зараз перевантажений. Спробуйте за хвилину.",
      );
    }
    if (error instanceof Anthropic.APIError) {
      return errorResponse(
        502,
        `Помилка ШІ (${error.status ?? "?"}). Спробуйте ще раз.`,
      );
    }
    throw error;
  }
};
