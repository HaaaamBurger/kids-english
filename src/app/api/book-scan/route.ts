import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MAX_SCAN_PAGES, ScannedBookSchema } from "@/lib/book-scan-schema";
import { isTeacherRequest, TEACHER_ONLY_MESSAGE } from "@/lib/supabase-server";

/*
  Reads a few pages of the teacher's book (already cut out in her browser) and returns
  units, lessons 1.1, 1.2…, grammar and words. The key stays on the server (.env.local).
  Nothing is stored here: the pages are sent to Claude once and the answer goes back.
*/

const MODEL = "claude-haiku-5-5";
const MAX_PDF_BYTES = 30 * 1024 * 1024;

const INSTRUCTIONS = `You read pages from an English coursebook for children (A1–A2). Extract only the course structure and vocabulary, never long texts.

If these pages include the table of contents, use it: list EVERY unit it shows with ALL its lessons and grammar, even units whose own pages are not included here. Go through the whole contents table to the end; do not stop after the first unit.

Return every unit you see on these pages:
- number: the unit number. "Get started", "Starter" or "Welcome" units are 0.
- topic: the unit's short topic in English, e.g. "My home". Empty if not shown.
- sections: every lesson inside the unit, in order, e.g. code "1.2", title "Where is it?". A unit usually has several lessons (1.1, 1.2, 1.3, 1.4, 1.5…): list all of them. If the book has no numbers, number them yourself as unit.lesson.
  grammar: the grammar point of that lesson in standard English naming, e.g. "Present Continuous", "There is / There are", "Can / Can't", "Have got / Has got", "Past Simple", "Comparatives and superlatives", "Prepositions of place". Empty if the lesson has none.
- words: vocabulary the book presents to learn (vocabulary boxes, picture labels, word lists). term in English as printed; translation into Ukrainian (use the book's translation if printed, otherwise a short natural one for a 10-year-old); section: the lesson code the word belongs to, or empty.

Skip instructions, reading texts, songs, page numbers and exercises. Do not invent units or words that are not on the pages.`;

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

  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("pdf" in body) ||
    typeof body.pdf !== "string"
  ) {
    return errorResponse(400, "Не отримала сторінки книги.");
  }
  const pages =
    "pages" in body && typeof body.pages === "number" ? body.pages : 0;
  if (pages < 1 || pages > MAX_SCAN_PAGES) {
    return errorResponse(400, `За раз можна до ${MAX_SCAN_PAGES} сторінок.`);
  }
  if (body.pdf.length * 0.75 > MAX_PDF_BYTES) {
    return errorResponse(
      413,
      "Сторінки завеликі. Спробуйте менше сторінок за раз.",
    );
  }

  const client = new Anthropic();
  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      output_config: {
        effort: "medium",
        format: zodOutputFormat(ScannedBookSchema),
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: {
                type: "base64",
                media_type: "application/pdf",
                data: body.pdf,
              },
            },
            { type: "text", text: INSTRUCTIONS },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return errorResponse(
        422,
        "ШІ відмовився читати ці сторінки. Спробуйте інші сторінки.",
      );
    }
    if (response.stop_reason === "max_tokens") {
      return errorResponse(
        422,
        "На цих сторінках забагато всього. Спробуйте менше сторінок за раз.",
      );
    }
    if (!response.parsed_output) {
      return errorResponse(
        502,
        "ШІ повернув незрозумілу відповідь. Спробуйте ще раз.",
      );
    }
    // Short summary in the dev server log to see what the AI found; no book text.
    console.info(
      `[book-scan] ${pages} pages → ` +
        response.parsed_output.units
          .map(
            (unit) =>
              `unit ${unit.number}: ${unit.sections.map((section) => section.code).join(",") || "no lessons"}, ${unit.words.length} words`,
          )
          .join(" | "),
    );
    return Response.json({
      units: response.parsed_output.units,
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
    if (error instanceof Anthropic.BadRequestError) {
      return errorResponse(400, `ШІ не прийняв запит: ${error.message}`);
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
