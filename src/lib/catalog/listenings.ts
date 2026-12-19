import type { LessonListening } from "../listening";

/*
  The ready collection of listenings: our own short texts for 7–12 year olds, not taken from any textbook.
  They have no sound files: the device's English voice reads them.
*/

export type ReadyListening = LessonListening & { id: string; level: string; emoji: string };

type ItemSeed = [emoji: string, sentence: string];

const ready = (
  id: string,
  emoji: string,
  title: string,
  level: string,
  lines: string[],
  items: ItemSeed[],
): ReadyListening => ({
  id,
  emoji,
  title,
  level,
  script: lines.join("\n"),
  items: items.map(([itemEmoji, sentence], index) => ({
    id: `${id}-${index + 1}`,
    emoji: itemEmoji,
    sentence,
  })),
});

export const READY_LISTENINGS: ReadyListening[] = [
  ready(
    "my-pets", "🐶", "My pets", "A1",
    [
      "Hello! My name is Mia.",
      "I have got three pets.",
      "My dog is big and brown. He likes running in the park.",
      "My cat is small and white. She sleeps on my bed.",
      "I have got a rabbit, too. He eats carrots every day.",
      "I love my pets!",
    ],
    [
      ["🐶", "Mia has got a big brown [dog]."],
      ["🌳", "The dog likes running in the [park]."],
      ["🛏️", "The cat sleeps on Mia's [bed]."],
      ["🥕", "The rabbit eats [carrots] every day."],
    ],
  ),
  ready(
    "christmas-eve", "🎄", "Christmas Eve", "A1",
    [
      "It is Christmas Eve. It is snowing outside.",
      "Ben and Lucy are in the living room.",
      "Ben is putting a star on the tree.",
      "Lucy is making cookies with her mum.",
      "Dad is wrapping a present for Grandma.",
      "The cat is sleeping in a box.",
      "Merry Christmas, everyone!",
    ],
    [
      ["🌨️", "It is [snowing] outside."],
      ["⭐", "Ben is putting a [star] on the tree."],
      ["🍪", "Lucy is making [cookies] with her mum."],
      ["🎁", "Dad is wrapping a [present] for Grandma."],
      ["📦", "The cat is sleeping in a [box]."],
    ],
  ),
  ready(
    "in-the-cafe", "🥪", "In the café", "A1",
    [
      "Waiter: Hello! What would you like?",
      "Sam: I would like a sandwich, please.",
      "Waiter: Would you like some juice?",
      "Sam: No, thank you. Can I have some water?",
      "Waiter: Of course. And for dessert?",
      "Sam: Ice cream, please! How much is it?",
      "Waiter: It is five pounds.",
      "Sam: Here you are. Thank you!",
    ],
    [
      ["🥪", "Sam would like a [sandwich]."],
      ["💧", "Sam wants some [water] to drink."],
      ["🍨", "For dessert he has got [ice cream]."],
      ["💷", "It is [five] pounds."],
    ],
  ),
  ready(
    "my-room", "🛋️", "Where is it?", "A1",
    [
      "Mum: Leo, your room is a mess!",
      "Leo: Sorry, Mum. Where is my ball?",
      "Mum: It is under the table.",
      "Leo: And where are my books?",
      "Mum: They are on the chair.",
      "Leo: I can't find my hat.",
      "Mum: Look! It is behind the door.",
      "Leo: Thanks, Mum! My phone is in my bag.",
    ],
    [
      ["⚽", "The ball is [under] the table."],
      ["📚", "The books are [on] the chair."],
      ["🧢", "The hat is [behind] the door."],
      ["📱", "The phone is [in] the bag."],
    ],
  ),
  ready(
    "my-day", "⏰", "Emma's day", "A1+",
    [
      "Emma gets up at seven o'clock.",
      "She has breakfast with her brother.",
      "She goes to school by bus.",
      "After school she plays tennis with her friends.",
      "In the evening she does her homework.",
      "She reads a book and goes to bed at nine.",
    ],
    [
      ["⏰", "Emma [gets up] at seven o'clock."],
      ["🚌", "She [goes] to school by bus."],
      ["🎾", "After school she [plays] tennis."],
      ["✏️", "In the evening she [does] her homework."],
      ["📖", "She [reads] a book in bed."],
    ],
  ),
  ready(
    "at-the-zoo", "🦁", "At the zoo", "A1+",
    [
      "Today our class is at the zoo.",
      "Look! The monkeys are climbing a tree.",
      "The lion is sleeping in the sun.",
      "Two penguins are swimming in the water.",
      "An elephant is eating an apple.",
      "Our teacher is taking photos. We are having fun!",
    ],
    [
      ["🐒", "The monkeys are [climbing] a tree."],
      ["🦁", "The lion is [sleeping] in the sun."],
      ["🐧", "Two penguins are [swimming]."],
      ["🐘", "An elephant is [eating] an apple."],
      ["📷", "The teacher is [taking] photos."],
    ],
  ),
  ready(
    "last-weekend", "🚲", "Last weekend", "A2",
    [
      "Kate: Hi, Max! How was your weekend?",
      "Max: It was great! On Saturday I went to the beach.",
      "Kate: Was it hot?",
      "Max: No, it was windy. We flew a kite.",
      "Kate: What did you do on Sunday?",
      "Max: I rode my bike and we had a picnic. And you?",
      "Kate: I stayed at home and watched a film.",
    ],
    [
      ["🏖️", "On Saturday Max [went] to the beach."],
      ["🪁", "They [flew] a kite."],
      ["🚲", "On Sunday Max [rode] his bike."],
      ["🧺", "They [had] a picnic."],
      ["🎬", "Kate [watched] a film at home."],
    ],
  ),
  ready(
    "holiday-plans", "✈️", "Holiday plans", "A2",
    [
      "Anna: The winter holidays start tomorrow! What are you going to do?",
      "Oleh: I am going to visit my grandparents in the mountains.",
      "Anna: Are you going to ski?",
      "Oleh: Yes! And we are going to build a huge snowman.",
      "Anna: I am going to stay in the city. I am going to learn to skate.",
      "Oleh: Let's meet after the holidays and look at our photos!",
    ],
    [
      ["⛰️", "Oleh is going to the [mountains]."],
      ["⛄", "They are going to build a huge [snowman]."],
      ["🏙️", "Anna is going to stay in the [city]."],
      ["⛸️", "Anna is going to learn to [skate]."],
    ],
  ),
];
