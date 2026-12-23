import { Link } from "@tanstack/react-router";
import { buttonStyles } from "../../components/ui/Button";
import { APP_NAME } from "../../lib/config";

export function About() {
  return (
    <div>
      {/* Hero - navy header with gold accent */}
      <section className="relative overflow-hidden bg-navy-900 py-24 md:py-36 px-4">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-24 -top-24 h-[500px] w-[500px] rounded-full bg-gold-500/10 blur-[120px]" />
          <div className="absolute -bottom-24 -left-24 h-[400px] w-[400px] rounded-full bg-white/5 blur-[100px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
          <h1 className="mt-8 text-5xl font-extrabold tracking-tight text-white sm:text-7xl">
            About {APP_NAME}
          </h1>
          <p className="mt-8 max-w-2xl mx-auto text-lg text-white/80 leading-relaxed">
            The story behind HBstudio - why we built it, what drives us, and what we set out to accomplish.
          </p>
        </div>
      </section>

      {/* CEO statement */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">A word from the CEO</h2>
            <p className="mt-6 text-xl text-gold-500 font-semibold italic">
              "Build for consistency, not intensity."
            </p>
          </div>

          <div className="space-y-8 text-navy-900/90 leading-relaxed text-lg">
            <p>
              {APP_NAME} was born from a simple frustration: most fitness apps are built for people
              who already know what they're doing. They track reps, but they don't help you show up.
              They charge premium prices but leave you to figure out the rest on your own.
            </p>
            <p>
              I started HBstudio because I wanted a place where showing up matters more than being
              perfect. A gym where your first class counts as much as your hundredth. Where booking
              a session takes thirty seconds, not thirty minutes. Where your progress is tracked
              automatically, and a missed week doesn't lock you out - it just means you're welcome
              back whenever you're ready.
            </p>
            <p>
              Our drive is straightforward: remove every friction point between you and a workout.
              No contracts. No hidden fees. No complicated cancellation. Just classes, check-ins,
              progress tracking, and trainers who actually care about your form - not your follower
              count.
            </p>
            <p>
              What we set out to accomplish is equally simple. We want every member to leave feeling
              better than when they arrived. We want your streak to mean something. We want HBstudio
              to be the gym you actually stick with - not the one you sign up for in January and
              forget by February.
            </p>
          </div>
        </div>
      </section>

      {/* Vision */}
      <section className="py-24 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-4xl">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-16 items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gold-500/10 px-6 py-2 mb-6 border border-gold-500/20 text-gold-300 text-sm font-medium uppercase tracking-wider">
                Our vision
              </div>
              <h2 className="text-4xl font-bold tracking-tight mb-6">A gym that fits your life</h2>
              <p className="text-white/70 text-lg leading-relaxed mb-6">
                We envision a world where staying fit doesn't require sacrifice - where your
                membership works around your schedule, your budget, and your energy level, not
                against it.
              </p>
              <p className="text-white/70 text-lg leading-relaxed">
                HBstudio is built for the person who trains at 6 AM before work, the parent who
                squeezes in a class between school drop-offs, and the beginner who's never stepped
                into a gym before. Everyone belongs here.
              </p>
            </div>
            <div className="space-y-6">
              <div className="rounded-3xl border border-gold-500/20 bg-white/5 p-8">
                <h3 className="text-xl font-bold text-white mb-3">Consistency over intensity</h3>
                <p className="text-white/60 leading-relaxed">
                  Show up once, then show up again. Your streak is your scoreboard.
                </p>
              </div>
              <div className="rounded-3xl border border-gold-500/20 bg-white/5 p-8">
                <h3 className="text-xl font-bold text-white mb-3">Transparent everything</h3>
                <p className="text-white/60 leading-relaxed">
                  Clear pricing, no contracts, no surprise fees. You always know what you're paying for.
                </p>
              </div>
              <div className="rounded-3xl border border-gold-500/20 bg-white/5 p-8">
                <h3 className="text-xl font-bold text-white mb-3">Real people, real results</h3>
                <p className="text-white/60 leading-relaxed">
                  Trainers who correct your form, members who cheer you on, and progress you can see.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">Our mission</h2>
            <p className="mt-6 text-xl text-gold-500 font-semibold italic">
              Make consistent training accessible to everyone.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                title: "Book in seconds",
                text: "Live class schedule, instant booking, and waitlist - all from your phone.",
              },
              {
                title: "Track every rep",
                text: "Log workouts, watch your volume climb, and celebrate personal records.",
              },
              {
                title: "Check in with QR",
                text: "Scan at the front desk and keep your visit streak alive.",
              },
              {
                title: "No contracts",
                text: "Switch or cancel your plan anytime. No lock-in, no hidden fees.",
              },
              {
                title: "Expert guidance",
                text: "Certified trainers who correct your form and program for results.",
              },
              {
                title: "Built to last",
                text: "A gym you actually stick with - not one you quit by February.",
              },
            ].map((m) => (
              <div key={m.title} className="rounded-3xl border border-gold-500/20 bg-white p-8 hover:border-gold-500/50 transition-colors">
                <h3 className="text-xl font-bold text-navy-900 mb-3">{m.title}</h3>
                <p className="text-navy-900/70 leading-relaxed">{m.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-4xl rounded-3xl border border-gold-500/30 bg-white/5 p-16 md:p-24 text-center">
          <h2 className="text-4xl font-bold tracking-tight text-white mb-6">Ready to start?</h2>
          <p className="mt-4 text-gold-300 text-lg mb-10 leading-relaxed">
            Join HBstudio and train on your terms. No contracts, no hidden fees.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/register" className={buttonStyles("primary", "lg")}>
              Create account
            </Link>
            <Link to="/plans" className={buttonStyles("secondary", "lg")}>
              View membership plans
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
