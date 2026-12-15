import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { SongWordsRequestSchema, SongWordsSchema } from "@/lib/song";
import { isTeacherRequest, TEACHER_ONLY_MESSAGE } from "@/lib/supabase-server";

/*
  «Розібрати слова з ШІ» for the song stage: one Claude Haiku call that translates every word and
  phrase of the lyrics the teacher pasted, in the song's context, and marks slang. Only the title
  and the lyrics are sent; nothing is saved here. The teacher checks the result before the lesson.
*/

const MODEL = "claude-haiku-5-5";

const INSTRUCTIONS = `You help a Ukrainian teacher of English take a song apart with children aged 9–11. You get the song's lyrics. Build its glossary.

Rules:
- One entry for every distinct word of the lyrics, written exactly as in the lyrics but in lower case ("snowflakes", "gonna", "don't"). Skip only "a", "an", "the" and bare interjections (oh, yeah, la, na, ooh).
- Also add multi-word phrases (2–4 words) whose meaning is not the sum of their words: phrasal verbs, idioms, set phrases ("let it go", "all I want", "deck the halls"). Write them exactly as they appear in the lyrics, lower case.
- translation: short natural Ukrainian for the meaning IN THIS SONG, as a children's glossary would give it. Verbs in the form that fits the line is fine.
- isSlang: true for slang, short spoken forms and non-standard grammar (gonna, wanna, gotta, ain't, ya, 'cause, y'all, kinda, lemme). Plain contractions like don't, I'm, it's are not slang.
- note: for slang and idioms one short line in Ukrainian with the full form and meaning, e.g. "gonna = going to — збираюся щось зробити". Otherwise "".
- isKey: true for the 8–16 words and phrases most worth learning from this song for a child at A1–A2. Not for pronouns, articles, auxiliaries or prepositions.
- Never invent words that are not in the lyrics. Do not repeat or quote the lyrics in any other field.`;

const errorResponse = (status: number, message: string) => Response.json({ error: message }, { status });

export const POST = async (request: Request) => {
  if (!(await isTeacherRequest(request))) {
    return errorResponse(401, TEACHER_ONLY_MESSAGE);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return errorResponse(503, "Немає ключа ШІ. Додайте ANTHROPIC_API_KEY у файл .env.local і перезапустіть сервер.");
  }
  const parsed = SongWordsRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(400, "Потрібен текст пісні (до 4000 символів).");
  }
  const { title, lyrics } = parsed.data;

  const client = new Anthropic();
  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "low", format: zodOutputFormat(SongWordsSchema) },
      system: INSTRUCTIONS,
      messages: [{ role: "user", content: title ? `Song: ${title}\n\nLyrics:\n${lyrics}` : `Lyrics:\n${lyrics}` }],
    });
    if (response.stop_reason === "refusal") {
      return errorResponse(502, "ШІ не зміг розібрати цю пісню. Спробуйте іншу або додайте слова самі.");
    }
    if (response.stop_reason === "max_tokens") {
      return errorResponse(502, "Пісня задовга для одного розбору. Скоротіть текст до куплету й приспіву.");
    }
    const words = response.parsed_output?.words ?? [];
    if (words.length === 0) {
      return errorResponse(502, "ШІ не повернув слів. Спробуйте ще раз.");
    }
    console.info(`[song-words] ${response.usage.input_tokens} in / ${response.usage.output_tokens} out tokens`);
    return Response.json({ words });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return errorResponse(401, "Ключ ШІ не підходить. Перевірте ANTHROPIC_API_KEY у .env.local.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return errorResponse(429, "ШІ зараз перевантажений. Спробуйте за хвилину.");
    }
    if (error instanceof Anthropic.APIError) {
      return errorResponse(502, `Помилка ШІ (${error.status ?? "?"}). Спробуйте ще раз.`);
    }
    throw error;
  }
};
