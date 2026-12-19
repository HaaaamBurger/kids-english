/*
  Reads English aloud with the voices already on the device (free, works offline).
  We pick the nicest female voice we can find; the child or teacher can choose another on the game's start screen.
*/

const STORAGE_KEY = "kids-english.voice";

/** Better-sounding female voices, in English and as macOS names them in Ukrainian. */
const FEMALE_NAMES = [
  "ava",
  "zoe",
  "allison",
  "susan",
  "serena",
  "kate",
  "stephanie",
  "samantha",
  "karen",
  "moira",
  "tessa",
  "fiona",
  "victoria",
  "libby",
  "sonia",
  "maisie",
  "aria",
  "jenny",
  "michelle",
  "emma",
  "female",
  "ава",
  "зої",
  "еллісон",
  "сьюзен",
  "серена",
  "кейт",
  "саманта",
  "карен",
  "мойра",
  "тесса",
  "фіона",
  "вікторія",
];
/** Robotic or joke voices nobody should learn from. */
const NOVELTY = [
  "grandma",
  "grandpa",
  "rocko",
  "eddy",
  "reed",
  "albert",
  "bahh",
  "bells",
  "boing",
  "bubbles",
  "cellos",
  "zarvox",
  "organ",
  "trinoids",
  "whisper",
  "superstar",
  "jester",
  "wobble",
  "bad news",
  "good news",
  "fred",
  "ralph",
  "junior",
  "істеричний",
  "альберт",
  "бахх",
  "бульбашки",
  "вібрато",
  "віолончель",
  "дзвони",
  "зарвокс",
  "орган",
  "погані новини",
  "пружина",
  "підліток",
  "суперзірка",
  "триноїди",
  "фред",
  "хороші новини",
  "шепіт",
  "ральф",
];
const QUALITY = [
  "premium",
  "enhanced",
  "natural",
  "neural",
  "online",
  "google",
  "покращ",
  "преміум",
];
const EARLY_SYNTH = ["flo", "shelley", "sandy"];

const scoreVoice = (voice: SpeechSynthesisVoice) => {
  const name = voice.name.toLowerCase();
  if (NOVELTY.some((word) => name.includes(word))) return -100;
  let score = 0;
  if (QUALITY.some((word) => name.includes(word))) score += 20;
  if (FEMALE_NAMES.some((word) => name.includes(word))) score += 10;
  if (EARLY_SYNTH.some((word) => name.startsWith(word))) score += 3;
  if (voice.lang === "en-GB") score += 2;
  if (voice.lang === "en-US") score += 1;
  return score;
};

const englishVoicesNow = () =>
  typeof window === "undefined" || !("speechSynthesis" in window)
    ? []
    : window.speechSynthesis
        .getVoices()
        .filter(
          (voice) =>
            voice.lang.toLowerCase().startsWith("en") &&
            scoreVoice(voice) > -100,
        )
        .toSorted((a, b) => scoreVoice(b) - scoreVoice(a));

let cachedVoices: SpeechSynthesisVoice[] = [];

/** Voices arrive asynchronously in Chrome; subscribe for a list that fills in. */
export const subscribeVoices = (onChange: () => void) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window))
    return () => {};
  const update = () => {
    cachedVoices = englishVoicesNow();
    onChange();
  };
  window.speechSynthesis.addEventListener("voiceschanged", update);
  update();
  return () =>
    window.speechSynthesis.removeEventListener("voiceschanged", update);
};

export const getVoices = () => cachedVoices;
export const getServerVoices = (): SpeechSynthesisVoice[] => [];

export const readChosenVoice = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export const chooseVoice = (voiceURI: string) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, voiceURI);
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
  }
};

const currentVoice = () => {
  const voices = cachedVoices.length > 0 ? cachedVoices : englishVoicesNow();
  const chosen = readChosenVoice();
  return voices.find((voice) => voice.voiceURI === chosen) ?? voices[0];
};

const SPEAK_RATE = 0.88;
const SPEAK_PITCH = 1.05;

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export const stopSpeaking = () => {
  spokenNow.utterance = null;
  if (canSpeak()) window.speechSynthesis.cancel();
};

/** Chrome may garbage-collect a phrase while it's being read, and then its `onend` never comes. */
const spokenNow: { utterance: SpeechSynthesisUtterance | null } = { utterance: null };

type SpeakOptions = { rate?: number; pitch?: number };

/**
 * Reads an English word aloud, gently and a little slower. Does nothing where speech isn't available.
 * `onEnd` runs when this text has been read out (not when another text interrupts it).
 */
export const speakEnglish = (
  text: string,
  onEnd?: () => void,
  { rate = SPEAK_RATE, pitch = SPEAK_PITCH }: SpeakOptions = {},
) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = currentVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? "en-GB";
  utterance.rate = rate;
  utterance.pitch = pitch;
  if (onEnd) utterance.onend = onEnd;
  spokenNow.utterance = utterance;
  window.speechSynthesis.speak(utterance);
};
