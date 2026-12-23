import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { isTeacherRequest, TEACHER_ONLY_MESSAGE } from "@/lib/supabase-server";
import {
  TranslateWordRequestSchema,
  TranslateWordSchema,
} from "@/lib/translate-word-schema";

/*
  «Переклад від ШІ»: one Claude Haiku call that suggests the Ukrainian translation of a word
  the teacher adds to the dictionary. Only the word and the folder's name are sent.
*/

const MODEL = "claude-haiku-5-5";

const INSTRUCTIONS = `You help a Ukrainian teacher of English for children aged 9–10. Give the Ukrainian translation of the English word or phrase, as a coursebook glossary would.

Rules:
- The most common meaning for children; if a topic is given, the meaning that fits it.
- Short: one or two words, lowercase unless it is a name. Two common meanings may go together separated by ", ".
- Nouns in the nominative singular (or as given), verbs in the infinitive. No explanations, no transliteration.`;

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
  const parsed = TranslateWordRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return errorResponse(400, "Потрібне англійське слово.");
  }
  const { word, topic } = parsed.data;

  const client = new Anthropic();
  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 200,
      output_config: {
        effort: "low",
        format: zodOutputFormat(TranslateWordSchema),
      },
      system: INSTRUCTIONS,
      messages: [
        {
          role: "user",
          content: topic ? `Topic: ${topic}\nWord: ${word}` : `Word: ${word}`,
        },
      ],
    });
    const translation = response.parsed_output?.translation.trim();
    if (response.stop_reason === "refusal" || !translation) {
      return errorResponse(
        502,
        "ШІ не зміг перекласти. Впишіть переклад самі.",
      );
    }
    console.info(
      `[translate-word] ${response.usage.input_tokens} in / ${response.usage.output_tokens} out tokens`,
    );
    return Response.json({ translation });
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
