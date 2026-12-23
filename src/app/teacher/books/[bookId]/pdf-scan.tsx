"use client";

import { FileText, ScanText } from "lucide-react";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import type { ParsedUnit } from "@/lib/book-import";
import { MAX_SCAN_PAGES, type ScannedBook } from "@/lib/book-scan-schema";
import { plural } from "@/lib/plural";

/** Claude Haiku 5.5: $0.10 per million input tokens, $0.50 per million output tokens. */
const INPUT_USD_PER_TOKEN = 0.1 / 1_000_000;
const OUTPUT_USD_PER_TOKEN = 0.5 / 1_000_000;
/** A PDF page is read as text plus a picture of the page, roughly this many tokens. */
const TOKENS_PER_PAGE = 3000;
const EXPECTED_OUTPUT_TOKENS = 6000;

const formatUsd = (usd: number) =>
  usd < 0.01 ? "менше 1 цента" : `≈ $${usd.toFixed(2)}`;

/** Cuts the chosen pages out in the browser, so only they are sent and paid for. */
const cutPages = async (file: File, from: number, to: number) => {
  const { PDFDocument } = await import("pdf-lib");
  const source = await PDFDocument.load(await file.arrayBuffer(), {
    ignoreEncryption: true,
  });
  const total = source.getPageCount();
  const last = Math.min(to, total);
  if (from > last) return { pdf: "", pages: 0, total };
  const part = await PDFDocument.create();
  const indices = Array.from(
    { length: last - from + 1 },
    (_, index) => from - 1 + index,
  );
  const pages = await part.copyPages(source, indices);
  pages.forEach((page) => part.addPage(page));
  return { pdf: await part.saveAsBase64(), pages: pages.length, total };
};

const toParsed = (scanned: ScannedBook): ParsedUnit[] =>
  scanned.units.map((unit) => ({
    number: unit.number,
    topic: unit.topic,
    sections: unit.sections.map((section) => ({
      code: section.code,
      title: section.title,
      grammar: section.grammar || undefined,
    })),
    words: unit.words.map((word) => ({
      term: word.term,
      translation: word.translation,
      section: word.section || undefined,
    })),
  }));

type Status =
  | { kind: "idle" }
  | { kind: "working"; text: string }
  | { kind: "error"; text: string }
  | { kind: "done"; text: string };

const isScanResult = (
  data: unknown,
): data is ScannedBook & { usage?: { input: number; output: number } } =>
  Boolean(
    data &&
    typeof data === "object" &&
    "units" in data &&
    Array.isArray(data.units),
  );

const errorText = (data: unknown) =>
  data &&
  typeof data === "object" &&
  "error" in data &&
  typeof data.error === "string"
    ? data.error
    : "Не вийшло прочитати сторінки. Спробуйте ще раз.";

/** PDF + page range → the AI reads those pages → the same preview as pasted text. */
export const PdfScan = ({
  onResult,
}: {
  onResult: (units: ParsedUnit[]) => void;
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("15");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const first = Number(from);
  const last = Number(to);
  const rangeValid =
    Number.isInteger(first) &&
    Number.isInteger(last) &&
    first >= 1 &&
    last >= first;
  const pageCount = rangeValid ? last - first + 1 : 0;
  const tooMany = pageCount > MAX_SCAN_PAGES;
  const estimate =
    pageCount * TOKENS_PER_PAGE * INPUT_USD_PER_TOKEN +
    EXPECTED_OUTPUT_TOKENS * OUTPUT_USD_PER_TOKEN;
  const working = status.kind === "working";

  const scan = async () => {
    if (!file || !rangeValid || tooMany) return;
    try {
      setStatus({ kind: "working", text: "Вирізаю сторінки…" });
      const part = await cutPages(file, first, last);
      if (part.pages === 0) {
        setStatus({
          kind: "error",
          text: `У файлі лише ${part.total} ${plural(part.total, "сторінка", "сторінки", "сторінок")}.`,
        });
        return;
      }
      setStatus({
        kind: "working",
        text: `ШІ читає ${part.pages} ${plural(part.pages, "сторінку", "сторінки", "сторінок")}… Це може тривати до хвилини.`,
      });
      const response = await fetch("/api/book-scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await teacherAuthHeaders()),
        },
        body: JSON.stringify({ pdf: part.pdf, pages: part.pages }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok || !isScanResult(data)) {
        setStatus({ kind: "error", text: errorText(data) });
        return;
      }
      const cost = data.usage
        ? data.usage.input * INPUT_USD_PER_TOKEN +
          data.usage.output * OUTPUT_USD_PER_TOKEN
        : null;
      setStatus({
        kind: "done",
        text: `Готово. ${cost === null ? "" : `Коштувало ${formatUsd(cost)}. `}Перевірте нижче й натисніть «Заповнити юніти».`,
      });
      onResult(toParsed(data));
    } catch {
      setStatus({
        kind: "error",
        text: "Не вдалося відкрити PDF. Можливо, файл захищений паролем.",
      });
    }
  };

  return (
    <div className="rounded-[20px] bg-brand-50 p-5">
      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
        <ScanText
          aria-hidden="true"
          className="size-5 text-brand-700"
          strokeWidth={2.25}
        />
        PDF книги через ШІ
      </h3>
      <p className="mt-1 text-sm text-ink-muted">
        ШІ прочитає лише вибрані сторінки й знайде юніти, теми 1.1, 1.2…,
        граматику й слова з перекладом. Сторінки вирізаються у вашому браузері,
        до ШІ йдуть тільки вони й ніде не зберігаються.
      </p>
      <div className="mt-4 grid grid-cols-[1fr_120px_120px] items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold text-ink">PDF книги</span>
          <label className="flex h-12 cursor-pointer items-center gap-2 rounded-[14px] border-2 border-line-control bg-surface-card px-4 font-bold text-ink has-focus-visible:shadow-focus">
            <FileText
              aria-hidden="true"
              className="size-5 shrink-0 text-brand-600"
              strokeWidth={2.25}
            />
            <span className="truncate">{file ? file.name : "Обрати файл"}</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              aria-label="PDF книги"
              className="sr-only"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setStatus({ kind: "idle" });
              }}
            />
          </label>
        </div>
        <Field label="Зі сторінки" htmlFor="scan-from">
          <TextInput
            id="scan-from"
            type="number"
            min={1}
            inputMode="numeric"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
        <Field label="По сторінку" htmlFor="scan-to">
          <TextInput
            id="scan-to"
            type="number"
            min={1}
            inputMode="numeric"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </Field>
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        Номер сторінки — як у PDF-переглядачі. Здебільшого він збігається з
        надрукованим у книзі, але якщо в PDF є зайві сторінки на початку,
        перевірте, що відкривається на цьому номері. Книгу можна читати
        частинами (2–3 зміст, потім юніт за юнітом): нове додається, нічого не
        стирається. До {MAX_SCAN_PAGES} сторінок за раз.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          onClick={scan}
          disabled={!file || !rangeValid || tooMany || working}
        >
          <ScanText aria-hidden="true" className="size-5" strokeWidth={2.25} />
          {working ? "Читаю…" : "Прочитати сторінки"}
        </Button>
        {!file && (
          <p className="text-sm font-bold text-peach-700">
            ← Спершу оберіть PDF книги
          </p>
        )}
        {file && rangeValid && !tooMany && (
          <p className="text-sm font-bold text-ink">
            {pageCount} {plural(pageCount, "сторінка", "сторінки", "сторінок")}{" "}
            · ціна {formatUsd(estimate)} (Claude Haiku 5.5)
          </p>
        )}
        {tooMany && (
          <p className="text-sm font-bold text-ink-danger">
            Забагато: до {MAX_SCAN_PAGES} сторінок за раз.
          </p>
        )}
      </div>
      <p
        role="status"
        className={
          status.kind === "error"
            ? "mt-3 text-sm font-bold text-ink-danger"
            : "mt-3 text-sm font-bold text-ink"
        }
      >
        {status.kind === "idle" ? "" : status.text}
      </p>
    </div>
  );
};
