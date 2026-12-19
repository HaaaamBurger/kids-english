/*
  Grammar practice the system adds by itself, so a lesson on "Present Continuous" gets
  exercises even when the teacher typed only words. Our own simple sentences for
  9–10 year olds, not taken from any textbook. Ids match the grammar templates.
*/

import { SENTENCE_PACKS } from "./catalog/grammar-more-sentences";
import { VERB_PACKS } from "./catalog/grammar-more-verbs";
import type { GrammarPack } from "./catalog/grammar-pack";

/** "She ___ a book now." with the right form first, then wrong ones. */
export type ChooseItem = { sentence: string; answer: string; wrong: string[] };
/** The wrong word's position (by spaces) and what it should be. */
export type MistakeItem = { sentence: string; wrongIndex: number; fix: string };

export type GrammarTopic = {
  id: string;
  title: string;
  /** Recognises the topic in a unit's grammar title or a contents line. */
  match: RegExp;
  choose: ChooseItem[];
  /** Correct sentences; the game shuffles their words. */
  order: string[];
  mistakes: MistakeItem[];
};

const c = (
  sentence: string,
  answer: string,
  ...wrong: string[]
): ChooseItem => ({ sentence, answer, wrong });
const m = (sentence: string, wrongIndex: number, fix: string): MistakeItem => ({
  sentence,
  wrongIndex,
  fix,
});

const bareWord = (word: string) => word.replace(/[.,!?]+$/, "");

const toTopic = (pack: GrammarPack): GrammarTopic => ({
  id: pack.id,
  title: pack.title,
  match: pack.match,
  choose: pack.choose.map(([sentence, answer, ...wrong]) =>
    c(sentence, answer, ...wrong),
  ),
  order: pack.order,
  mistakes: pack.mistakes.map(([sentence, wrong, fix]) =>
    m(
      sentence,
      sentence.split(" ").findIndex((word) => bareWord(word) === wrong),
      fix,
    ),
  ),
});

const MORE_PACKS = [...VERB_PACKS, ...SENTENCE_PACKS];

const BASE_TOPICS: GrammarTopic[] = [
  {
    id: "simple-vs-continuous",
    title: "Present Simple vs Present Continuous",
    match: /simple\s*(vs|and|or|\/)\s*(present\s*)?continuous/i,
    choose: [
      c("I usually ___ to school by bus.", "go", "am going", "goes"),
      c("Look! Mum ___ a cake.", "is making", "makes", "make"),
      c("We ___ English on Mondays.", "have", "are having", "has"),
      c("Shh! The baby ___ now.", "is sleeping", "sleeps", "sleep"),
      c("My dad ___ coffee every morning.", "drinks", "is drinking", "drink"),
      c("They ___ football at the moment.", "are playing", "play", "plays"),
    ],
    order: [
      "She always walks to school.",
      "Right now he is reading a comic.",
      "We often watch films on Fridays.",
      "Look, the cat is climbing the tree!",
    ],
    mistakes: [
      m("Every Sunday I going to the park.", 3, "go"),
      m("Listen! The birds sing now.", 3, "are singing"),
      m("Listen! Dad sings now.", 2, "is singing"),
      m("Look! It snows outside.", 2, "is snowing"),
    ],
  },
  {
    id: "present-continuous",
    title: "Present Continuous",
    match: /present\s*continuous|present\s*progressive|-ing\s*now/i,
    choose: [
      c("She ___ a book now.", "is reading", "reads", "are reading"),
      c("We ___ a snowman.", "are making", "is making", "making"),
      c("I ___ my homework at the moment.", "am doing", "is doing", "do"),
      c("Tom and Max ___ in the garden.", "are running", "is running", "runs"),
      c("The dog ___ its tail.", "is wagging", "are wagging", "wag"),
      c("___ you listening to me?", "Are", "Is", "Am"),
    ],
    order: [
      "Tom is playing football now.",
      "We are eating lunch in the kitchen.",
      "Is your sister watching TV?",
      "I am not sleeping.",
    ],
    mistakes: [
      m("She are reading a comic.", 1, "is"),
      m("I is drawing a dragon.", 1, "am"),
      m("They are swim in the sea.", 2, "swimming"),
      m("He are not singing.", 1, "is"),
    ],
  },
  {
    id: "present-simple",
    title: "Present Simple",
    match: /present\s*simple|simple\s*present/i,
    choose: [
      c("My sister ___ milk every day.", "drinks", "drink", "is drink"),
      c("I ___ to school at eight.", "go", "goes", "going"),
      c("He ___ like spiders.", "doesn't", "don't", "isn't"),
      c("___ your brother play chess?", "Does", "Do", "Is"),
      c("Cats ___ fish.", "like", "likes", "liking"),
      c("Our teacher ___ funny stories.", "tells", "tell", "telling"),
    ],
    order: [
      "I get up at seven o'clock.",
      "She plays the piano after school.",
      "Do you like ice cream?",
      "My dad doesn't eat meat.",
    ],
    mistakes: [
      m("She play tennis on Saturdays.", 1, "plays"),
      m("He don't like carrots.", 1, "doesn't"),
      m("Do your mum work in a shop?", 0, "Does"),
      m("We goes to the park.", 1, "go"),
    ],
  },
  {
    id: "past-simple",
    title: "Past Simple",
    match: /past\s*simple|simple\s*past|was\s*\/\s*were|was,?\s*were/i,
    choose: [
      c("Yesterday I ___ my grandma.", "visited", "visit", "visits"),
      c("We ___ at the zoo last Sunday.", "were", "was", "are"),
      c("She ___ a funny film last night.", "watched", "watch", "watching"),
      c("I ___ a big fish last summer!", "caught", "catched", "catch"),
      c("He ___ go to school on Monday.", "didn't", "doesn't", "wasn't"),
      c("___ you see the rainbow?", "Did", "Do", "Were"),
    ],
    order: [
      "We played in the snow yesterday.",
      "My cat was very hungry.",
      "Did you go to the cinema?",
      "I didn't see the bus.",
    ],
    mistakes: [
      m("I goed to the park yesterday.", 1, "went"),
      m("They was at home last night.", 1, "were"),
      m("She didn't liked the soup.", 2, "like"),
      m("We play football yesterday.", 1, "played"),
    ],
  },
  {
    id: "be-going-to",
    title: "Be going to",
    match: /going\s*to/i,
    choose: [
      c("I ___ going to visit my cousin.", "am", "is", "are"),
      c("They ___ going to build a treehouse.", "are", "is", "am"),
      c("She is going ___ a cake.", "to bake", "bake", "baking"),
      c("___ you going to play tomorrow?", "Are", "Is", "Do"),
      c("We ___ going to be late!", "aren't", "isn't", "don't"),
      c("Look at the clouds! It's going ___.", "to rain", "rain", "raining"),
    ],
    order: [
      "I am going to learn to swim.",
      "We are going to visit the castle.",
      "Is he going to play the drums?",
      "She isn't going to buy a dog.",
    ],
    mistakes: [
      m("He are going to ride a horse.", 1, "is"),
      m("I am going play chess.", 3, "to play"),
      m("They is going to sing.", 1, "are"),
      m("We going to watch a film.", 1, "are going"),
    ],
  },
  {
    id: "there-is-are",
    title: "There is / There are",
    match: /there\s*(is|are|'s)/i,
    choose: [
      c("There ___ a lamp on the desk.", "is", "are", "am"),
      c("There ___ two beds in my room.", "are", "is", "be"),
      c("___ there a TV in the kitchen?", "Is", "Are", "Do"),
      c("There ___ any books on the shelf.", "aren't", "isn't", "don't"),
      c("There ___ some apples in the bowl.", "are", "is", "has"),
      c("There ___ a cat under the table.", "is", "are", "have"),
    ],
    order: [
      "There is a sofa in the living room.",
      "There are three chairs in the kitchen.",
      "Is there a garden behind the house?",
      "There aren't any posters on the wall.",
    ],
    mistakes: [
      m("There are a mirror in the bathroom.", 1, "is"),
      m("There is four windows in my room.", 1, "are"),
      m("Are there a fridge in the kitchen?", 0, "Is"),
      m("There isn't any cushions on the sofa.", 1, "aren't"),
    ],
  },
  {
    id: "have-got",
    title: "Have got / Has got",
    match: /ha(ve|s)\s*got/i,
    choose: [
      c("I ___ got a new bike.", "have", "has", "am"),
      c("She ___ got long hair.", "has", "have", "is"),
      c("They ___ got a dog.", "haven't", "hasn't", "aren't"),
      c("___ he got a sister?", "Has", "Have", "Is"),
      c("My cat ___ got green eyes.", "has", "have", "is"),
      c("We ___ got a big garden.", "have", "has", "are"),
    ],
    order: [
      "I have got two brothers.",
      "She has got a red scooter.",
      "Have you got a pet?",
      "He hasn't got a phone.",
    ],
    mistakes: [
      m("He have got a skateboard.", 1, "has"),
      m("I has got a green bag.", 1, "have"),
      m("Has they got a car?", 0, "Have"),
      m("She haven't got a ruler.", 1, "hasn't"),
    ],
  },
  {
    id: "polite-questions",
    title: "Polite questions",
    match: /polite|would you like|can i have|could you/i,
    choose: [
      c("___ I have a candy cane, please?", "Can", "Do", "Am"),
      c("Would you ___ a cookie?", "like", "likes", "liking"),
      c("___ you help me, please?", "Could", "Does", "Are"),
      c("Can I ___ a star, please?", "have", "has", "having"),
      c("Would you like some tea? — Yes, ___!", "please", "sorry", "hello"),
      c("___ I open the present now?", "May", "Am", "Does"),
    ],
    order: [
      "Can I have a present, please?",
      "Would you like a candy cane?",
      "Could you help me, please?",
      "May I open the box?",
    ],
    mistakes: [
      m("Can I has a star, please?", 2, "have"),
      m("Would you likes a cookie?", 2, "like"),
      m("Could you helps me, please?", 2, "help"),
      m("Do I have a candy cane, please?", 0, "Can"),
    ],
  },
  {
    id: "christmas-at-on",
    title: "At Christmas / On Christmas Day",
    match: /at\s*christmas|on\s*christmas/i,
    choose: [
      c("We get presents ___ Christmas.", "at", "on", "in"),
      c("We open presents ___ Christmas Day.", "on", "at", "in"),
      c("___ Christmas Eve my family sings carols.", "On", "At", "In"),
      c("We have snow ___ December.", "in", "on", "at"),
      c("What do you eat ___ Christmas?", "at", "on", "in"),
      c("___ New Year's Eve we watch fireworks.", "On", "At", "In"),
    ],
    order: [
      "We decorate the tree on Christmas Eve.",
      "I get presents at Christmas.",
      "On Christmas morning I open my stocking.",
      "We sing carols at Christmas.",
    ],
    mistakes: [
      m("We eat cookies on Christmas.", 3, "at"),
      m("I get presents in Christmas Day.", 3, "on"),
      m("At Christmas Eve we sing carols.", 0, "On"),
      m("We decorate the tree at Christmas Eve.", 4, "on"),
    ],
  },
  {
    id: "can",
    title: "Can / Can't",
    match: /\bcan\b/i,
    choose: [
      c("I ___ swim very well.", "can", "cans", "am"),
      c("Penguins ___ fly.", "can't", "don't can", "aren't"),
      c("___ you ride a bike?", "Can", "Do", "Are"),
      c("She can ___ the guitar.", "play", "plays", "playing"),
      c("My baby brother can't ___ yet.", "read", "reads", "reading"),
      c("Can he jump high? Yes, he ___.", "can", "does", "is"),
    ],
    order: [
      "I can climb a tree.",
      "Can your dog swim?",
      "My sister can't skate.",
      "We can sing a song together.",
    ],
    mistakes: [
      m("She cans dance.", 1, "can"),
      m("He can plays football.", 2, "play"),
      m("I can swam very fast.", 2, "swim"),
      m("I can drawing horses.", 2, "draw"),
    ],
  },
  {
    id: "comparatives",
    title: "Comparatives and superlatives",
    match: /comparative|superlative|порівнян/i,
    choose: [
      c("An elephant is ___ than a mouse.", "bigger", "big", "biggest"),
      c("This is the ___ day of the year!", "best", "better", "good"),
      c("My bag is ___ than yours.", "heavier", "heavy", "more heavy"),
      c("A cheetah is the ___ animal.", "fastest", "faster", "most fast"),
      c(
        "Maths is ___ than art for me.",
        "more difficult",
        "difficulter",
        "most difficult",
      ),
      c("Winter is ___ than summer.", "colder", "coldest", "more cold"),
    ],
    order: [
      "My brother is taller than me.",
      "This is the biggest cake in the shop.",
      "Cats are quieter than dogs.",
      "The blue box is the smallest.",
    ],
    mistakes: [
      m("A car is fast than a bike.", 3, "faster"),
      m("She is the taller girl in class.", 3, "tallest"),
      m("Today is gooder than yesterday.", 2, "better"),
      m("My room is biger than yours.", 3, "bigger"),
    ],
  },
  {
    id: "possessive-adjectives",
    title: "Possessive adjectives",
    match: /possessive/i,
    choose: [
      c("This is my sister. ___ name is Ann.", "Her", "His", "She"),
      c("We love ___ teacher.", "our", "we", "us"),
      c("Tom has got a dog. ___ dog is brown.", "His", "Her", "He"),
      c("They are in ___ garden.", "their", "there", "they"),
      c("Is this ___ pencil, Max?", "your", "you", "yours"),
      c("The cat is eating ___ food.", "its", "it's", "it"),
    ],
    order: [
      "My bedroom is very small.",
      "Their house has got a red door.",
      "Is this your jacket?",
      "Her favourite colour is purple.",
    ],
    mistakes: [
      m("This is she bike.", 2, "her"),
      m("We are playing with we ball.", 4, "our"),
      m("He likes he teacher.", 2, "his"),
      m("They love they dog.", 2, "their"),
    ],
  },
  {
    id: "plural-nouns",
    title: "Plural nouns",
    match: /plural/i,
    choose: [
      c("I have got two ___.", "boxes", "boxs", "box"),
      c("There are five ___ in the room.", "children", "childs", "childrens"),
      c("Three ___ are on the farm.", "sheep", "sheeps", "sheepes"),
      c("She has got two ___.", "babies", "babys", "babyes"),
      c("I brush my ___ every morning.", "teeth", "tooths", "tooth"),
      c("There are lots of ___ in the park.", "leaves", "leafs", "leaf"),
    ],
    order: [
      "There are two mice in the kitchen.",
      "The children are playing outside.",
      "I can see three buses.",
      "My feet are cold.",
    ],
    mistakes: [
      m("I have got two fishs.", 4, "fish"),
      m("There are three mans in the car.", 3, "men"),
      m("She has got four puppys.", 4, "puppies"),
      m("We need six glass.", 3, "glasses"),
    ],
  },
  {
    id: "prepositions-place",
    title: "Prepositions of place",
    match: /preposition|in\s*\/\s*on|next\s*to|between/i,
    choose: [
      c("The cat is ___ the box. I can't see it!", "in", "on", "next"),
      c("The lamp is ___ the table.", "on", "in", "between"),
      c("The ball is ___ the bed.", "under", "over to", "in front"),
      c(
        "The bank is ___ the shop and the café.",
        "between",
        "next",
        "behind of",
      ),
      c("Sit ___ to me, please.", "next", "near to", "between"),
      c("The tree is ___ the house.", "behind", "behind of", "back"),
    ],
    order: [
      "My shoes are under the bed.",
      "The clock is on the wall.",
      "Is the park next to the school?",
      "The dog is between the two chairs.",
    ],
    mistakes: [
      m("The book is in the table.", 3, "on"),
      m("The cat is next the sofa.", 3, "next to"),
      m("The TV is on front of the sofa.", 3, "in"),
      m("The shop is between the bank to the café.", 6, "and"),
    ],
  },
  {
    id: "prefixes",
    title: "Prefixes",
    match: /prefix/i,
    choose: [
      c("She lost her toy. She is very ___.", "unhappy", "rehappy", "dishappy"),
      c(
        "I made a mistake. I must ___ the sentence.",
        "rewrite",
        "unwrite",
        "diswrite",
      ),
      c("He ___ spiders. They are scary!", "dislikes", "unlikes", "relikes"),
      c(
        "Don't be ___ to your brother. Be nice!",
        "unkind",
        "rekind",
        "diskind",
      ),
      c("I love this book. I want to ___ it.", "reread", "unread", "disread"),
      c("We don't think the same. We ___.", "disagree", "unagree", "reagree"),
    ],
    order: [
      "I am unhappy today.",
      "Please rewrite this sentence.",
      "My cat dislikes water.",
      "It is unkind to laugh at people.",
    ],
    mistakes: [
      m("She is dishappy today.", 2, "unhappy"),
      m("Please unwrite this sentence.", 1, "rewrite"),
      m("My cat unlikes water.", 2, "dislikes"),
      m("It is diskind to laugh at people.", 2, "unkind"),
    ],
  },
];

// Order matters: the more specific topic must come before the one it contains.
export const GRAMMAR_TOPICS: GrammarTopic[] = [
  ...MORE_PACKS.filter((pack) => pack.isSpecific).map(toTopic),
  ...BASE_TOPICS,
  ...MORE_PACKS.filter((pack) => !pack.isSpecific).map(toTopic),
];

export const findGrammarTopic = (id: string) =>
  GRAMMAR_TOPICS.find((topic) => topic.id === id);

/** First topic the text names, e.g. "1.3 Present Continuous: questions" → present-continuous. */
export const matchGrammarTopic = (text: string) =>
  GRAMMAR_TOPICS.find((topic) => topic.match.test(text));

/** All topics named in a lesson's "A · B" grammar line, without repeats. */
export const grammarTopicsIn = (grammarLine?: string): GrammarTopic[] => {
  if (!grammarLine) return [];
  const found = grammarLine
    .split("·")
    .map((part) => matchGrammarTopic(part))
    .filter((topic): topic is GrammarTopic => Boolean(topic));
  return [...new Map(found.map((topic) => [topic.id, topic])).values()];
};

/**
  Sentences made for one lesson (by the AI or the teacher), saved inside the lesson.
  They play like a topic of the bank; a short rule can feed the explanation screen.
*/
export type LessonGrammarPractice = {
  title: string;
  /** Short rule in Ukrainian for the explanation card, when the system has no card for this title. */
  rule?: string;
  examples?: string[];
  choose: ChooseItem[];
  order: string[];
  mistakes: MistakeItem[];
};

const sameTitle = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export const hasPracticeItems = (practice?: LessonGrammarPractice) =>
  Boolean(
    practice &&
    practice.choose.length + practice.order.length + practice.mistakes.length >
      0,
  );

/**
  Topics the grammar games use for a lesson: the lesson's own sentences first, then the
  bank's topics. A bank topic with the same title as the lesson's own is left out:
  the sentences written for this lesson replace it.
*/
export const lessonGrammarTopics = (lesson: {
  grammarTopic?: string;
  grammarPractice?: LessonGrammarPractice;
}): GrammarTopic[] => {
  const practice = lesson.grammarPractice;
  const bank = grammarTopicsIn(lesson.grammarTopic);
  if (!practice || !hasPracticeItems(practice)) return bank;
  const own: GrammarTopic = {
    id: "lesson-practice",
    title: practice.title,
    match: /$^/,
    choose: practice.choose,
    order: practice.order,
    mistakes: practice.mistakes,
  };
  const ownMatch = matchGrammarTopic(practice.title);
  return [
    own,
    ...bank.filter(
      (topic) =>
        !sameTitle(topic.title, practice.title) && topic.id !== ownMatch?.id,
    ),
  ];
};

/** Splits a sentence into the tiles children tap, keeping the end punctuation on the last word. */
export const sentenceWords = (sentence: string) =>
  sentence.split(/\s+/).filter(Boolean);
