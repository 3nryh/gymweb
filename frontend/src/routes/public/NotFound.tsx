import { Link } from "@tanstack/react-router";
import { buttonStyles } from "../../components/ui/Button";

export function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-5xl" aria-hidden="true">
        🧭
      </p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">That page does not exist or has moved.</p>
      <Link to="/" className={`${buttonStyles("primary")} mt-6`}>
        Back to home
      </Link>
    </div>
  );
}
