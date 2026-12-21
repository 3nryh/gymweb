import { Link } from "@tanstack/react-router";
import { Button, buttonStyles } from "./Button";
import { EmptyState } from "./EmptyState";

type Props = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

/** The standard "something failed" screen with a Try again button. */
export function ErrorState({
  title = "Something went wrong",
  description = "Please try again. If the problem continues, the server may be waking up.",
  onRetry,
}: Props) {
  return (
    <EmptyState
      icon="⚠️"
      title={title}
      description={description}
      action={onRetry ? <Button onClick={onRetry}>Try again</Button> : undefined}
    />
  );
}

/** Shown by the router when a page crashes while rendering. */
export function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  const message = error instanceof Error ? error.message : "An unexpected error occurred.";
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-5xl" aria-hidden="true">
        💥
      </p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">This page hit a problem</h1>
      <p className="mt-2 text-sm text-slate-600">{message || "An unexpected error occurred."}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link to="/" className={buttonStyles("secondary")}>
          Go home
        </Link>
      </div>
    </div>
  );
}
