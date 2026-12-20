import { Button } from "../../components/ui/Button";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
};

export function Pager({ page, totalPages, total, onChange }: Props) {
  if (totalPages <= 1) {
    return <p className="text-sm text-slate-500">{total} {total === 1 ? "result" : "results"}</p>;
  }
  return (
    <div className="flex items-center justify-between text-sm text-slate-600">
      <span>
        Page {page} of {totalPages} · {total} results
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
