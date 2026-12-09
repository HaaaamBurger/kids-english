"use client";

import { Plus, X } from "lucide-react";
import type { GrammarTable } from "@/lib/teacher-store";

const MAX_COLUMNS = 6;

type GrammarTableEditorProps = {
  table: GrammarTable;
  onChange: (table: GrammarTable) => void;
};

/** Editable table: rename and remove columns, edit cells, add and remove rows. */
export const GrammarTableEditor = ({
  table,
  onChange,
}: GrammarTableEditorProps) => {
  const setCell = (rowIndex: number, columnIndex: number, value: string) =>
    onChange({
      ...table,
      rows: table.rows.map((row, index) =>
        index === rowIndex
          ? row.map((cell, cellIndex) =>
              cellIndex === columnIndex ? value : cell,
            )
          : row,
      ),
    });

  const setColumn = (columnIndex: number, value: string) =>
    onChange({
      ...table,
      columns: table.columns.map((column, index) =>
        index === columnIndex ? value : column,
      ),
    });

  const addColumn = () =>
    onChange({
      columns: [...table.columns, `Колонка ${table.columns.length + 1}`],
      rows: table.rows.map((row) => [...row, ""]),
    });

  const removeColumn = (columnIndex: number) =>
    onChange({
      columns: table.columns.filter((_, index) => index !== columnIndex),
      rows: table.rows.map((row) =>
        row.filter((_, index) => index !== columnIndex),
      ),
    });

  const addRow = () =>
    onChange({ ...table, rows: [...table.rows, table.columns.map(() => "")] });

  const removeRow = (rowIndex: number) =>
    onChange({
      ...table,
      rows: table.rows.filter((_, index) => index !== rowIndex),
    });

  const cellClass =
    "w-full rounded-lg border-2 border-transparent bg-transparent px-2 py-1.5 text-sm text-ink placeholder:text-ink-subtle hover:border-line focus:border-brand-500 focus:bg-surface-card focus:shadow-focus focus:outline-none";

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-[20px] border-2 border-line">
        <table className="w-full border-collapse text-left">
          <thead className="bg-brand-50">
            <tr>
              {table.columns.map((column, columnIndex) => (
                <th
                  key={columnIndex}
                  scope="col"
                  className="border-b-2 border-line p-1.5 align-top"
                >
                  <div className="flex items-center gap-1">
                    <input
                      aria-label={`Назва колонки ${columnIndex + 1}`}
                      value={column}
                      onChange={(event) =>
                        setColumn(columnIndex, event.target.value)
                      }
                      className={`${cellClass} font-bold`}
                    />
                    {table.columns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeColumn(columnIndex)}
                        aria-label={`Видалити колонку «${column || columnIndex + 1}»`}
                        className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-card hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                      >
                        <X
                          aria-hidden="true"
                          className="size-3.5"
                          strokeWidth={2.5}
                        />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th scope="col" className="w-10 border-b-2 border-line">
                <span className="sr-only">Дії з рядком</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-b border-line last:border-b-0"
              >
                {row.map((cell, columnIndex) => (
                  <td key={columnIndex} className="p-1.5 align-top">
                    <input
                      aria-label={`Рядок ${rowIndex + 1}, ${table.columns[columnIndex] || `колонка ${columnIndex + 1}`}`}
                      value={cell}
                      onChange={(event) =>
                        setCell(rowIndex, columnIndex, event.target.value)
                      }
                      className={
                        columnIndex === 0
                          ? `${cellClass} font-semibold`
                          : cellClass
                      }
                    />
                  </td>
                ))}
                <td className="p-1.5 align-middle">
                  <button
                    type="button"
                    onClick={() => removeRow(rowIndex)}
                    aria-label={`Видалити рядок ${rowIndex + 1}`}
                    className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <X
                      aria-hidden="true"
                      className="size-3.5"
                      strokeWidth={2.5}
                    />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-line-strong px-4 py-2 text-sm font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Рядок
        </button>
        {table.columns.length < MAX_COLUMNS && (
          <button
            type="button"
            onClick={addColumn}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-line-strong px-4 py-2 text-sm font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Колонка
          </button>
        )}
      </div>
    </div>
  );
};
