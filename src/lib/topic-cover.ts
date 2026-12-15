/** A picture for a topic's cover, guessed from its title and words; the first match wins. */
const TOPIC_COVERS: { emoji: string; keys: string[] }[] = [
  { emoji: "🎄", keys: ["christmas", "new year", "gift", "santa", "tree"] },
  { emoji: "❄️", keys: ["winter", "snow", "cold", "scarf"] },
  { emoji: "🍳", keys: ["kitchen", "cook", "food", "fridge", "breakfast"] },
  { emoji: "🧺", keys: ["chore", "dishwasher", "washing", "tidy", "clean"] },
  { emoji: "🧳", keys: ["going to", "holiday", "travel", "trip", "weekend"] },
  { emoji: "🏙️", keys: ["town", "city", "cinema", "bank", "café"] },
  { emoji: "🐶", keys: ["animal", "pet", "dog", "cat"] },
  { emoji: "🎒", keys: ["school", "classroom", "teacher", "pencil"] },
  { emoji: "⚽", keys: ["sport", "football", "play", "game"] },
];

export const coverEmojiFor = (words: string[]) => {
  const text = words.join(" ").toLowerCase();
  return TOPIC_COVERS.find((cover) => cover.keys.some((key) => text.includes(key)))?.emoji ?? "✨";
};
