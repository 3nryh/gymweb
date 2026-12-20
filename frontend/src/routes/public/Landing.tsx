import { Link } from "@tanstack/react-router";
import { buttonStyles } from "../../components/ui/Button";

// Simple placeholder for now. The full landing page with animations is built on Day 9.
const features = [
  { icon: "📅", title: "Book classes", text: "See the schedule and reserve your spot in seconds." },
  { icon: "💳", title: "Flexible plans", text: "Pick a membership that fits how often you train." },
  { icon: "📈", title: "Track progress", text: "Log workouts, beat your records, keep your streak." },
];

export function Landing() {
  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 py-10 sm:py-16">
      <div className="max-w-2xl sm:max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Train smarter. Book faster. <span className="text-brand-600">Get stronger.</span>
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Your gym membership, class bookings and workout history in one place.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Link to="/register" className={buttonStyles("primary", "lg")}>
            Create an account
          </Link>
          <Link to="/login" className={buttonStyles("secondary", "lg")}>
            Sign in
          </Link>
        </div>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-3 px-3 sm:px-0">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-3xl" aria-hidden="true">
              {f.icon}
            </div>
            <h2 className="mt-3 font-semibold text-slate-900">{f.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{f.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
