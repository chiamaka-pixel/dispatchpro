import { PAGE_SIZE } from "../../lib/job-filters";

type Props = {
  page: number;
  total: number;
  onPage: (page: number) => void;
};

const BUTTON_CLASS =
  "min-h-11 rounded-md border border-border bg-bg px-4 text-sm font-medium text-text hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50";

export function Pagination({ page, total, onPage }: Props) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;

  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between border-t border-border px-6 py-4"
    >
      <p className="text-sm text-text-muted">
        Page {page} of {pages}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className={BUTTON_CLASS}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
          className={BUTTON_CLASS}
        >
          Next
        </button>
      </div>
    </nav>
  );
}