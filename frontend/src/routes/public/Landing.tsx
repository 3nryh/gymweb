import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { buttonStyles } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { MuscleMap } from "../../components/visuals/MuscleMap";

const WHAT_WE_OFFER = [
  { title: "Class Booking", text: "Browse the live schedule and book your spot in seconds. Join the waitlist when a class is full.", icon: "📅" },
  { title: "Workout Tracking", text: "Log every set, rep and weight. Watch your strength curve climb over time.", icon: "📈" },
  { title: "Progress Charts", text: "Visual weekly volume, personal records and exercise progress at a glance.", icon: "🏆" },
  { title: "QR Check-in", text: "Scan the front-desk QR code to check in and keep your streak going.", icon: "📱" },
  { title: "Membership Plans", text: "Flexible plans that fit how often you train. Switch or renew anytime.", icon: "💳" },
  { title: "Expert Trainers", text: "Certified trainers guide your form and programming so you train safely.", icon: "👨‍🏫" },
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

export function Landing() {
  const [openFaq, setOpenFaq] = useState<Set<number>>(new Set());
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);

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
{/* Hero — treadmill image over navy with gold accents */}
      <section className="relative overflow-hidden bg-navy-900 py-24 md:py-36 px-4">
        <img
          src="https://plus.unsplash.com/premium_photo-1671631630555-1cb3ffa7dfe6?auto=format&fit=crop&w=1600&q=80"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-navy-900/50" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-24 -top-24 h-[500px] w-[500px] rounded-full bg-gold-500/10 blur-[120px]" />
          <div className="absolute -bottom-24 -left-24 h-[400px] w-[400px] rounded-full bg-white/5 blur-[100px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <h1 className="mt-8 text-5xl font-extrabold tracking-tight text-white sm:text-7xl md:text-8xl">
            Build strength.<br />
            <span className="text-gold-400">Track every rep.</span>
          </h1>
          <p className="mt-8 max-w-2xl mx-auto text-lg text-white/80 leading-relaxed">
            Your membership, class bookings and workout history in one place. Built for the way you actually train.
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Link to="/register" className={buttonStyles("primary", "lg")}>
              Start training — Create account
            </Link>
            <Link to="/plans" className={buttonStyles("secondary", "lg")}>
              View membership plans
            </Link>
          </div>
        </div>
      </section>

      {/* What we offer — light background with navy cards */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">Everything you need to train</h2>
            <p className="mt-6 text-navy-900/70 text-lg">From booking your first class to hitting a personal record.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHAT_WE_OFFER.map((item) => (
              <div key={item.title} className={buttonStyles("secondary", "md")}>
                <Card title={item.title} description={item.text}>
                  <div className="text-3xl text-center">{item.icon}</div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Muscle map — explore muscle groups */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">Explore muscle groups</h2>
            <p className="mt-6 text-navy-900/70 text-lg">Tap a muscle to see which exercises target it.</p>
          </div>
          <div className="mx-auto max-w-sm">
            <MuscleMap selected={selectedMuscle} onSelect={setSelectedMuscle} showChips={true} />
          </div>
        </div>
      </section>

      {/* How it works — light background */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">How it works</h2>
            <p className="mt-6 text-navy-900/70 text-lg">Get started in three simple steps.</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {[
              { step: "01", title: "Create your account", text: "Sign up and verify your email in a minute." },
              { step: "02", title: "Pick a plan", text: "Choose the membership that fits how often you train." },
              { step: "03", title: "Book & train", text: "Reserve classes, log workouts and track your progress." },
            ].map((s) => (
              <div key={s.step} className="rounded-3xl border border-gold-500/20 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-500 text-navy-900 font-bold">{s.step}</div>
                <h3 className="mt-6 text-xl font-bold text-navy-900">{s.title}</h3>
                <p className="mt-3 text-navy-900/70">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social proof / testimonials — navy background */}
      <section className="py-24 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-white">What our members say</h2>
            <p className="mt-6 text-gold-300 text-lg">Real results from real people.</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-3xl border border-gold-500/30 bg-white/5 p-8">
                <div className="flex gap-1 text-gold-500 mb-6">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span key={star} className="text-sm">
                      {star <= t.rating ? "★" : "☆"}
                    </span>
                  ))}
                </div>
                <p className="text-xl italic text-white mb-6 leading-relaxed">"{t.text}"</p>
                <div>
                  <p className="font-bold text-white text-lg">{t.name}</p>
                  <p className="text-sm text-gold-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats band — navy background */}
      <section className="py-16 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-center">
          {[
            { value: "500+", label: "Active members" },
            { value: "50+", label: "Classes per week" },
            { value: "20+", label: "Certified trainers" },
            { value: "4.9", label: "Member rating" },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-4xl font-extrabold text-gold-400">{s.value}</p>
              <p className="mt-2 text-sm text-white/80">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">Frequently asked questions</h2>
            <p className="mt-6 text-navy-900/70 text-lg">Everything you want to know about HBstudio.</p>
          </div>
          <div className="space-y-4">
            {FAQS.map((faq, i) => (
              <div key={i} className={openFaq.has(i) ? "border-gold-500/30" : "border-gold-500/20 rounded-xl border bg-white p-6 shadow-sm"}>
                <button
                  onClick={() => toggleFaq(i)}
                  className="flex w-full items-center justify-between text-left"
                  aria-expanded={openFaq.has(i)}
                >
                  <h3 className="font-bold text-navy-900 text-lg">{faq.q}</h3>
                  <span className="text-gold-600">{openFaq.has(i) ? "−" : "+"}</span>
                </button>
                {openFaq.has(i) && (
                  <div className="mt-6 pt-6 border-t border-gold-500/30 text-navy-900/80 text-sm leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner — gold on navy */}
      <section className="py-20 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-4xl rounded-3xl border border-gold-500/30 bg-white/5 p-12 text-center">
          <h2 className="text-4xl font-bold tracking-tight text-white">Ready to start training?</h2>
          <p className="mt-4 text-gold-300 text-lg">Create your account and book your first class today.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/register" className={buttonStyles("primary", "lg")}>
              Start training — Create account
            </Link>
            <Link to="/plans" className={buttonStyles("secondary", "lg")}>
              View membership plans
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 px-4 border-t border-gold-500 bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
              <span className="font-bold text-white text-xl">HBstudio</span>
            </div>
            <nav className="flex gap-8 text-sm text-white">
              <Link to="/" className="hover:text-gold-500 transition-colors">Home</Link>
              <Link to="/plans" className="hover:text-gold-500 transition-colors">Plans</Link>
              <Link to="/contact" className="hover:text-gold-500 transition-colors">Contact</Link>
              <Link to="/login" className="hover:text-gold-500 transition-colors">Sign in</Link>
            </nav>
            <div className="flex gap-6 text-gold-400 text-sm">
              <a href="#" className="hover:text-gold-800 transition-colors" aria-label="Instagram">📷</a>
              <a href="#" className="hover:text-gold-800 transition-colors" aria-label="Twitter">𝕏</a>
              <a href="#" className="hover:text-gold-800 transition-colors" aria-label="WhatsApp">💬</a>
            </div>
          </div>
          <p className="mt-12 text-center text-xs text-white/60">
            &copy; {new Date().getFullYear()} HBstudio. Built for consistent training.
          </p>
        </div>
      </footer>
    </div>
  );
}
