import { GAMES, type GameId } from "./catalog/games";

/** Grammar and sentence games; the rest practise words. Used to alternate them in the plan. */
export const isSentenceGame = (id: GameId) =>
  GAMES.find((game) => game.id === id)?.category === "sentences";

/**
 * Words and grammar take turns, so children don't do four word games in a row.
 * Flashcards stay first: the words are learned before they are practised.
 */
export const interleaveGames = (ids: GameId[]): GameId[] => {
  const cards = ids.filter((id) => id === "flashcards");
  const wordGames = ids.filter(
    (id) => id !== "flashcards" && !isSentenceGame(id),
  );
  const sentenceGames = ids.filter((id) => isSentenceGame(id));
  const mixed: GameId[] = [];
  for (
    let index = 0;
    index < Math.max(wordGames.length, sentenceGames.length);
    index += 1
  ) {
    const word = wordGames[index];
    const sentence = sentenceGames[index];
    if (word) mixed.push(word);
    if (sentence) mixed.push(sentence);
  }
  return [...cards, ...mixed];
};
