"use client";

import {
  ClipboardList,
  Languages,
  Link2,
  MessagesSquare,
  Plus,
  Target,
  Upload,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { MaterialsEditor } from "@/components/materials-editor";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, TextInput } from "@/components/ui/field";
import { allBooks } from "@/lib/catalog/books";
import type { OwnBook } from "@/lib/teacher-store";
import { Toast } from "@/components/ui/toast";
import { BilingualListEditor } from "./bilingual-list-editor";
import {
  emptyGrammarDraft,
  fromGrammarDraft,
  GrammarSection,
  toGrammarDraft,
  type GrammarDraft,
} from "./grammar-section";
import { VocabCard } from "./vocab-card";
import { VocabImportDialog } from "./vocab-import-dialog";
import {
  newId,
  saveUnit,
  unitGrammars,
  useIsClient,
  useTeacherState,
  type BilingualLine,
  type CustomGrammarTemplate,
  type GrammarBlock,
  type Material,
  type UnitContent,
  type VocabItem,
} from "@/lib/teacher-store";

const findUnit = (unitId: string, ownBooks: OwnBook[]) => {
  for (const book of allBooks(ownBooks)) {
    const unit = book.units.find((item) => item.id === unitId);
    if (unit) return { book, unit };
  }
  return null;
};

export const UnitEditor = () => {
  const { unitId } = useParams<{ unitId: string }>();
  const { units, grammarTemplates, books } = useTeacherState();
  const isClient = useIsClient();
  const found = findUnit(unitId, books);

  if (!isClient) return null;
  if (!found)
    return (
      <PageHeader
        title="Юніт не знайдено"
        back={{ href: "/teacher/books", label: "Мої книги" }}
      />
    );

  return (
    <UnitForm
      key={unitId}
      unitId={unitId}
      title={`${found.book.title} · ${found.unit.title}`}
      book={{
        href: `/teacher/books/${found.book.id}`,
        label: found.book.title,
      }}
      initial={units[unitId]}
      customTemplates={grammarTemplates}
    />
  );
};

const EMPTY_GRAMMAR: GrammarBlock = { title: "", rule: "", examples: [] };

type UnitFormProps = {
  unitId: string;
  title: string;
  book: { href: string; label: string };
  initial?: UnitContent;
  customTemplates: CustomGrammarTemplate[];
};

const UnitForm = ({
  unitId,
  title,
  book,
  initial,
  customTemplates,
}: UnitFormProps) => {
  const [topic, setTopic] = useState(initial?.topic ?? "");
  // Start with one empty card so the teacher can type straight away.
  const [vocabulary, setVocabulary] = useState<VocabItem[]>(() =>
    initial?.vocabulary.length
      ? initial.vocabulary
      : [{ id: newId(), term: "", translation: "" }],
  );
  const [grammarDrafts, setGrammarDrafts] = useState<GrammarDraft[]>(() => {
    const blocks = unitGrammars(initial);
    return blocks.length > 0
      ? blocks.map(toGrammarDraft)
      : [emptyGrammarDraft()];
  });
  const [phrases, setPhrases] = useState<BilingualLine[]>(
    initial?.phrases ?? [],
  );
  const [goals, setGoals] = useState<BilingualLine[]>(initial?.goals ?? []);
  const [materials, setMaterials] = useState<Material[]>(
    initial?.materials ?? [],
  );
  const [toastKey, setToastKey] = useState(0);
  const importDialogRef = useRef<HTMLDialogElement>(null);

  const [savedAt, setSavedAt] = useState<string | null>(null);

  const updateWord = (id: string, patch: Partial<VocabItem>) =>
    setVocabulary((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );

  const addEmptyWord = () => {
    const item: VocabItem = { id: newId(), term: "", translation: "" };
    setVocabulary((prev) => [...prev, item]);
    // Focus the new row once it's rendered.
    window.setTimeout(
      () => document.getElementById(`term-${item.id}`)?.focus(),
      0,
    );
  };

  const save = () => {
    saveUnit({
      sections: initial?.sections,
      unitId,
      topic: topic.trim(),
      vocabulary: vocabulary.filter((item) => item.term.trim()),
      ...(() => {
        const grammars = grammarDrafts
          .map(fromGrammarDraft)
          .filter(
            (block) => block.title || block.rule || block.examples.length,
          );
        return { grammars, grammar: grammars[0] ?? EMPTY_GRAMMAR };
      })(),
      phrases: phrases.filter((line) => line.english.trim()),
      goals: goals.filter((line) => line.english.trim()),
      materials,
    });
    setToastKey((key) => key + 1);
    setSavedAt(
      new Date().toLocaleTimeString("uk-UA", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
  };

  return (
    <>
      <PageHeader
        title={title}
        description="Заповніть один раз. Коли створюватимете урок із цього юніту, слова, граматика й матеріали підтягнуться самі."
        back={book}
      />

      <div className="flex flex-col gap-6">
        <Card>
          <Field
            label="Тема юніту"
            htmlFor="unit-topic"
            hint="Наприклад: My house, Food, At school"
          >
            <TextInput
              id="unit-topic"
              icon={ClipboardList}
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              autoComplete="off"
            />
          </Field>
        </Card>

        <Card>
          <SectionHeader
            icon={Languages}
            tone="bg-brand-100 text-brand-700"
            title="Словничок"
            count={vocabulary.length}
          />
          {vocabulary.length > 0 ? (
            <ul className="mb-5 grid grid-cols-2 gap-3">
              {vocabulary.map((item, index) => (
                <VocabCard
                  key={item.id}
                  item={item}
                  index={index}
                  onChange={(patch) => updateWord(item.id, patch)}
                  onRemove={() =>
                    setVocabulary((prev) =>
                      prev.filter((word) => word.id !== item.id),
                    )
                  }
                />
              ))}
            </ul>
          ) : (
            <p className="mb-5 rounded-[20px] bg-surface-muted px-5 py-4 text-ink-muted">
              Поки порожньо. Додайте слова по одному або вставте одразу весь
              список: з Quizlet, Word чи Google Таблиць.
            </p>
          )}
          <div className="flex flex-col items-start gap-3 border-t-2 border-line pt-5">
            <Button onClick={addEmptyWord} className="h-12 py-0 text-base">
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
              Додати слово
            </Button>
            <Button
              variant="secondary"
              onClick={() => importDialogRef.current?.showModal()}
              className="h-12 py-0 text-base"
            >
              <Upload
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
              Вставити списком
            </Button>
          </div>
          <VocabImportDialog
            dialogRef={importDialogRef}
            onImport={(items) => setVocabulary((prev) => [...prev, ...items])}
          />
        </Card>

        <GrammarSection
          drafts={grammarDrafts}
          onChange={setGrammarDrafts}
          customTemplates={customTemplates}
        />

        <Card>
          <SectionHeader
            icon={MessagesSquare}
            tone="bg-sky-100 text-sky-700"
            title="Фрази й вирази"
            count={phrases.length}
          />
          <p className="-mt-3 mb-4 text-sm text-ink-muted">
            Готові шматки мови, які діти вчать цілими: питання, відповіді,
            прохання.
          </p>
          <BilingualListEditor
            idPrefix="phrase"
            lines={phrases}
            onChange={setPhrases}
            englishLabel="Фраза"
            englishPlaceholder="How many rooms are there?"
            ukrainianPlaceholder="переклад заповниться сам"
            addLabel="Додати фразу"
          />
        </Card>

        <Card>
          <SectionHeader
            icon={Target}
            tone="bg-peach-100 text-peach-700"
            title="Цілі юніту"
            count={goals.length}
          />
          <p className="-mt-3 mb-4 text-sm text-ink-muted">
            Що дитина вмітиме після юніту. Побачать і діти, і батьки на своїй
            сторінці.
          </p>
          <BilingualListEditor
            idPrefix="goal"
            lines={goals}
            onChange={setGoals}
            englishLabel="Ціль"
            englishPlaceholder="I can talk about my house."
            ukrainianPlaceholder="Я можу розповісти про свій дім."
            addLabel="Додати ціль"
            starters={[
              "I can name ",
              "I can talk about ",
              "I can ask ",
              "I can understand ",
            ]}
          />
        </Card>

        <Card>
          <SectionHeader
            icon={Link2}
            tone="bg-pink-100 text-pink-700"
            title="Матеріали"
            count={materials.length}
          />
          <MaterialsEditor
            idPrefix="unit-material"
            materials={materials}
            onChange={setMaterials}
          />
        </Card>

        <div className="sticky bottom-4 z-10 flex items-center justify-end gap-4 rounded-full border-2 border-brand-200 bg-surface-card py-2.5 pr-2.5 pl-6">
          <p
            role="status"
            className="mr-auto text-sm font-semibold text-ink-muted"
          >
            {savedAt ? `Збережено о ${savedAt}` : "Зміни ще не збережені"}
          </p>
          <Button onClick={save}>Зберегти юніт</Button>
        </div>
      </div>
      {toastKey > 0 && <Toast key={toastKey} message="Зміни збережено" />}
    </>
  );
};

type SectionHeaderProps = {
  icon: typeof Languages;
  tone: string;
  title: string;
  count?: number;
  children?: ReactNode;
};

const SectionHeader = ({
  icon: Icon,
  tone,
  title,
  count,
}: SectionHeaderProps) => (
  <header className="mb-5 flex items-center gap-3">
    <span
      className={`flex size-10 items-center justify-center rounded-full ${tone}`}
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
    </span>
    <h2 className="font-display text-xl font-bold text-ink">
      {title}
      {count !== undefined && (
        <span className="ml-2 font-sans text-base font-semibold text-ink-subtle tabular-nums [-webkit-text-stroke:0]">
          ({count})
        </span>
      )}
    </h2>
  </header>
);
