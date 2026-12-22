import { Link, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { buttonStyles } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card } from "../../components/ui/Card";
import { formatMoney } from "../../lib/format";
import { usePlans } from "../../hooks/usePlans";

const TESTIMONIALS = [
  {
    name: "Chinedu Okafor",
    role: "Member since 2024",
    text: "HBstudio changed how I train. The class booking is seamless and the progress tracking keeps me honest.",
    rating: 5,
  },
  {
    name: "Aisha Bello",
    role: "Member since 2023",
    text: "Best gym in Lagos. The trainers actually care, and checking in with the QR code is so fast.",
    rating: 5,
  },
  {
    name: "Tunde Adeyemi",
    role: "Member since 2025",
    text: "I've never been consistent with workouts until I joined HBstudio. The app makes it easy to stay on track.",
    rating: 5,
  },
];

const BODY_READINGS = [
  {
    muscle: "Chest",
    tip: "Press variations (bench press, push-ups, cable fly) build the pectorals. Train chest 1–2x per week for balanced growth.",
    icon: "💪",
  },
  {
    muscle: "Back",
    tip: "Pull-ups, rows and deadlifts strengthen your lats, traps and lower back. A strong back improves posture.",
    icon: "🦾",
  },
  {
    muscle: "Legs",
    tip: "Squats, lunges and leg presses target quads, glutes and hamstrings. Never skip leg day — it powers everything else.",
    icon: "🦵",
  },
  {
    muscle: "Arms",
    tip: "Curls, extensions and dips build biceps and triceps. Combine with compound lifts for fuller arms.",
    icon: "💪",
  },
  {
    muscle: "Core",
    tip: "Planks, leg raises and Russian twists strengthen your abs and obliques. Core stability protects your spine.",
    icon: "🧘",
  },
  {
    muscle: "Shoulders",
    tip: "Overhead press, lateral raises and face pulls build rounded, strong shoulders. Train them with control.",
    icon: "🏋️",
  },
];

const FAQS = [
  {
    q: "Do I need to verify my email before I can book classes?",
    a: "Yes. After signing up, click the verification link in your email to activate your account, then you can book classes and log workouts.",
  },
  {
    q: "How does check-in work?",
    a: "Scan the QR code at the front desk with your phone when you arrive. Each check-in keeps your visit streak alive.",
  },
  {
    q: "Can I change my membership plan later?",
    a: "Yes. You can switch or renew your plan anytime from the Billing page in your dashboard.",
  },
  {
    q: "What happens if a class is full?",
    a: "You can join the waitlist. If a spot opens up, you'll be promoted automatically and notified by email.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes. Sign up and explore the site. Pick a paid plan when you're ready to book classes.",
  },
];

const WHAT_WE_OFFER = [
  { title: "Class Booking", text: "Browse the live schedule and book your spot in seconds. Join the waitlist when a class is full." },
  { title: "Workout Tracking", text: "Log every set, rep and weight. Watch your strength curve climb over time." },
  { title: "Progress Charts", text: "Visual weekly volume, personal records and exercise progress at a glance." },
  { title: "QR Check-in", text: "Scan the front-desk QR code to check in and keep your streak going." },
  { title: "Membership Plans", text: "Flexible plans that fit how often you train. Switch or renew anytime." },
  { title: "Expert Trainers", text: "Certified trainers guide your form and programming so you train safely." },
];

export function Landing() {
  const [openFaq, setOpenFaq] = useState<Set<number>>(new Set());
  const plans = usePlans();

  const toggleFaq = (i: number) => {
    setOpenFaq((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden py-20 md:py-32 px-4">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-navy-900/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
        </div>

        <div className="mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-1.5 text-xs font-semibold text-white uppercase tracking-wider">
            HBstudio
          </div>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-navy-900 sm:text-6xl">
            Train smarter. Book faster. Get stronger.
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-lg text-slate-600">
            Your membership, class bookings and workout history in one place. Built for the way you actually train.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/register" className={buttonStyles("primary", "lg")}>
              Create an account
            </Link>
            <Link to="/plans" className={buttonStyles("secondary", "lg")}>
              See plans
            </Link>
          </div>
        </div>
      </section>

      {/* What we offer */}
      <section className="py-20 px-4 bg-white">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">What we offer</h2>
            <p className="mt-4 text-slate-600">Everything you need to train consistently and see results.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHAT_WE_OFFER.map((item, i) => (
              <div key={item.title} className={buttonStyles("secondary", "md")}>
                <div className="rounded-xl border border-gold-500/20 bg-white p-6 shadow-sm">
                  <div className="text-3xl mb-3">{i % 2 === 0 ? "💪" : "🏋️"}</div>
                  <h3 className="text-lg font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-3 text-slate-600">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-3xl bg-navy-900 p-10 md:p-16 text-white text-center">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Our mission</h2>
            <p className="text-xl slate-300/90 max-w-xl mx-auto leading-relaxed">
              HBstudio exists to make fitness simple, consistent and rewarding. We believe anyone can
              build strength — you just need the right plan, a place to train, and a way to see your
              progress. That's what we built.
            </p>
          </div>
        </div>
      </section>

      {/* Word from the team */}
      <section className="py-20 px-4 bg-white">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">Word from the team</h2>
            <p className="mt-4 text-slate-600">Meet the people behind HBstudio.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="h-12 w-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-lg mb-4">HB</div>
              <h3 className="text-lg font-bold text-navy-900">Henry Smart</h3>
              <p className="text-sm text-slate-500 mb-3">Founder & CEO</p>
              <p className="text-slate-600">"I built HBstudio because I was tired of complicated gym apps. Training should be simple, visible and motivating."</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="h-12 w-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-lg mb-4">HB</div>
              <h3 className="text-lg font-bold text-navy-900">Tolu Okafor</h3>
              <p className="text-sm text-slate-500 mb-3">Head Trainer</p>
              <p className="text-slate-600">"Good form beats heavy weight every time. Our trainers make sure you move well before you move heavy."</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="h-12 w-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-lg mb-4">HB</div>
              <h3 className="text-lg font-bold text-navy-900">Chinwe Nwachukwu</h3>
              <p className="text-sm text-slate-500 mb-3">Trainer</p>
              <p className="text-slate-600">"Consistency beats intensity. Show up, check in, and the results will follow."</p>
            </div>
          </div>
        </div>
      </section>

      {/* Body readings */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">How your body grows</h2>
            <p className="mt-4 text-slate-600">A quick guide to training each part of your body.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BODY_READINGS.map((reading) => (
              <Card key={reading.muscle} title={reading.muscle} description={reading.tip}>
                <div className="text-2xl text-center">{reading.icon}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">What members say</h2>
            <p className="mt-4 text-slate-300">Real results from real people.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl border border-slate-700 bg-white/5 p-6 shadow-sm">
                <div className="flex gap-1 text-gold-500 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span key={star} className="text-sm">
                      {star <= t.rating ? "★" : "☆"}
                    </span>
                  ))}
                </div>
                <p className="text-slate-300 italic mb-4">"{t.text}"</p>
                <div>
                  <p className="font-bold">{t.name}</p>
                  <p className="text-sm text-slate-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4 bg-white">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">Frequently asked questions</h2>
            <p className="mt-4 text-slate-600">Everything you want to know about HBstudio.</p>
          </div>
          <div className="space-y-3">
            {FAQS.map((faq, i) => (
              <div key={i} className={openFaq.has(i) ? "border-gold-500/30" : "border-slate-200 rounded-xl border bg-white p-5 shadow-sm"}>
                <button
                  onClick={() => toggleFaq(i)}
                  className="flex w-full items-center justify-between text-left"
                  aria-expanded={openFaq.has(i)}
                >
                  <h3 className="font-semibold text-navy-900">{faq.q}</h3>
                  <span className="text-gold-600">{openFaq.has(i) ? "−" : "+"}</span>
                </button>
                {openFaq.has(i) && (
                  <div className="mt-4 pt-4 border-t border-slate-100 text-slate-600 text-sm leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">Simple pricing</h2>
            <p className="mt-4 text-slate-600">Pick a plan and change it any time.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {(plans.data ?? []).map((plan) => (
              <div key={plan.id} className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm flex flex-col">
                <h3 className="text-lg font-bold text-navy-900">{plan.name}</h3>
                <p className="mt-2">
                  <span className="text-3xl font-extrabold text-navy-900">{formatMoney(plan.priceMinor, plan.currency)}</span>
                  <span className="text-sm text-slate-500 ml-1"> / {plan.intervalDays} days</span>
                </p>
                <p className="mt-4 text-sm text-slate-600">
                  {plan.classLimitPerMonth === null ? "Unlimited classes" : `${plan.classLimitPerMonth} classes per month`}
                </p>
                {plan.description && <p className="mt-2 text-sm text-slate-500">{plan.description}</p>}
                <Link
                  to="/register"
                  className="mt-auto inline-flex items-center justify-center rounded-lg border border-brand-600 bg-brand-600 px-6 py-3 text-base font-semibold text-white hover:bg-brand-700 transition-colors"
                >
                  Choose {plan.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact form */}
      <section className="py-20 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-2xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Get in touch</h2>
            <p className="mt-4 text-slate-300">Have a question? We'd love to hear from you.</p>
          </div>
          <form className="space-y-4 rounded-2xl border border-slate-700 bg-white/5 p-8" onSubmit={(e) => e.preventDefault()}>
            <Input label="Full name" placeholder="Your name" />
            <Input label="Email" type="email" placeholder="you@example.com" />
            <Input label="Message" placeholder="How can we help you?" />
            <Button variant="primary" className="w-full">
              Send message
            </Button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-navy-900 flex items-center justify-center text-white font-bold text-lg">HB</div>
              <span className="font-bold text-navy-900 text-lg">HBstudio</span>
            </div>
            <nav className="flex gap-6 text-sm text-slate-600">
              <Link to="/" className="hover:text-brand-600 transition-colors">Home</Link>
              <Link to="/plans" className="hover:text-brand-600 transition-colors">Plans</Link>
              <Link to="/contact" className="hover:text-brand-600 transition-colors">Contact</Link>
              <Link to="/login" className="hover:text-brand-600 transition-colors">Sign in</Link>
            </nav>
            <div className="flex gap-4 text-slate-400 text-sm">
              <a href="#" className="hover:text-navy-900 transition-colors" aria-label="Instagram">📷</a>
              <a href="#" className="hover:text-navy-900 transition-colors" aria-label="Twitter">𝕏</a>
              <a href="#" className="hover:text-navy-900 transition-colors" aria-label="WhatsApp">💬</a>
            </div>
          </div>
          <p className="mt-8 text-center text-xs text-slate-500">
            &copy; {new Date().getFullYear()} HBstudio. Built for consistent training.
          </p>
        </div>
      </footer>
    </div>
  );
}
