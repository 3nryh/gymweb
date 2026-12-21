import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { Card } from "../../components/ui/Card";
import { ErrorState } from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/Button";
import { MuscleMap } from "../../components/visuals/MuscleMap";
import { usePlans } from "../../hooks/usePlans";
import { formatMoney } from "../../lib/format";
import { muscleLabel } from "../../lib/muscles";

/** A few well-known exercises per muscle, just for the demo on this page. */
const EXAMPLES: Record<string, string[]> = {
  chest: ["Bench Press", "Push-Up", "Cable Fly"],
  shoulders: ["Overhead Press", "Lateral Raise", "Face Pull"],
  biceps: ["Dumbbell Curl", "Pull-Up", "Lat Pulldown"],
  triceps: ["Tricep Dips", "Bench Press", "Overhead Press"],
  forearms: ["Farmer's Carry", "Hanging Leg Raise", "Pull-Up"],
  abs: ["Plank", "Hanging Leg Raise", "Russian Twist"],
  obliques: ["Russian Twist", "Plank"],
  traps: ["Deadlift", "Face Pull", "Farmer's Carry"],
  lats: ["Pull-Up", "Lat Pulldown", "Barbell Row"],
  lower_back: ["Deadlift", "Romanian Deadlift", "Barbell Row"],
  glutes: ["Hip Thrust", "Barbell Back Squat", "Walking Lunges"],
  quads: ["Barbell Back Squat", "Leg Press", "Walking Lunges"],
  hamstrings: ["Romanian Deadlift", "Deadlift", "Hip Thrust"],
  calves: ["Standing Calf Raise", "Walking Lunges", "Leg Press"],
};

const FEATURES = [
  { icon: "📅", title: "Book classes in seconds", text: "See the live schedule, grab a spot, or join the waitlist and get promoted automatically." },
  { icon: "🏆", title: "Track every lift", text: "Log sets, spot new personal records and watch your strength curve climb." },
  { icon: "📲", title: "Check in with a scan", text: "Scan the QR at the front desk and keep your visit streak alive." },
  { icon: "💳", title: "Plans that flex", text: "Pick a membership that fits how often you train. Switch or renew when you like." },
];

function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.45, delay }}
    >
      {children}
    </motion.div>
  );
}

function BodyMapDemo() {
  const [muscle, setMuscle] = useState<string | null>(null);
  const examples = muscle ? (EXAMPLES[muscle] ?? []) : [];

  return (
    <Card title="Try the body map" description="Tap a muscle to see exercises that train it">
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <MuscleMap selected={muscle} onSelect={setMuscle} showChips={false} />
        <div className="min-h-32 text-sm">
          {muscle ? (
            <div>
              <p className="font-semibold text-slate-900">{muscleLabel(muscle)}</p>
              <ul className="mt-2 space-y-1.5 text-slate-700">
                {examples.map((e) => (
                  <li key={e} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
                    {e}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">
                Members can filter classes and the exercise library this way.
              </p>
            </div>
          ) : (
            <p className="text-slate-500">Pick a muscle on the body to see example exercises here.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function PlansTeaser() {
  const plans = usePlans();

  if (plans.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  if (plans.isError || !plans.data) {
    return <ErrorState title="Could not load plans" onRetry={() => plans.refetch()} />;
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {plans.data.map((plan, i) => (
        <Reveal key={plan.id} delay={i * 0.08}>
          <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
            <p className="mt-3">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                {formatMoney(plan.priceMinor, plan.currency)}
              </span>
              <span className="text-sm text-slate-500"> / {plan.intervalDays} days</span>
            </p>
            <p className="mt-3 text-sm text-slate-600">
              {plan.classLimitPerMonth === null
                ? "Unlimited classes"
                : `${plan.classLimitPerMonth} classes per month`}
            </p>
            {plan.description && <p className="mt-1 text-sm text-slate-500">{plan.description}</p>}
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export function Landing() {
  const reduce = useReducedMotion();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <motion.div
            className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-100 blur-3xl"
            animate={reduce ? undefined : { y: [0, 24, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-orange-100 blur-3xl"
            animate={reduce ? undefined : { y: [0, -20, 0] }}
            transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:py-20 lg:grid-cols-2">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
              Classes · Plans · Progress
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Train smarter. Book faster. <span className="text-brand-600">Get stronger.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              Your membership, class bookings and workout history in one place. Built for the way you
              actually train.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className={buttonStyles("primary", "lg")}>
                Create an account
              </Link>
              <Link to="/plans" className={buttonStyles("secondary", "lg")}>
                See plans
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
          >
            <BodyMapDemo />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <Reveal>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Everything in one place</h2>
        </Reveal>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.07}>
              <div className="h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-3xl" aria-hidden="true">
                  {f.icon}
                </div>
                <h3 className="mt-3 font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <Reveal>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Simple pricing</h2>
              <p className="text-slate-600">Pick a plan and change it any time.</p>
            </div>
            <Link to="/plans" className="text-sm font-semibold text-brand-700 hover:underline">
              Compare plans &rarr;
            </Link>
          </div>
        </Reveal>
        <PlansTeaser />
      </section>

      {/* Closing call to action */}
      <section className="px-4 pb-16">
        <Reveal>
          <div className="mx-auto max-w-6xl rounded-3xl bg-slate-900 px-6 py-12 text-center text-white">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ready for your first class?</h2>
            <p className="mx-auto mt-2 max-w-lg text-slate-300">
              Create your account in a minute, pick a plan and book your spot.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/register" className={buttonStyles("primary", "lg")}>
                Get started
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center rounded-lg border border-slate-500 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Talk to us
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
