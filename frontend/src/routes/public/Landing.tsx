import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { buttonStyles } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card } from "../../components/ui/Card";
import { formatMoney } from "../../lib/format";
import { usePlans } from "../../hooks/usePlans";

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
{/* Hero — treadmill image over navy with gold accents */}
      <section className="relative overflow-hidden bg-navy-900 py-24 md:py-36 px-4">
        <img
          src="https://plus.unsplash.com/premium_photo-1661301057249-bd008eebd06a?auto=format&fit=crop&w=1600&q=80"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-navy-900/60" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -right-24 -top-24 h-[500px] w-[500px] rounded-full bg-gold-500/10 blur-[120px]" />
          <div className="absolute -bottom-24 -left-24 h-[400px] w-[400px] rounded-full bg-white/5 blur-[100px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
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

      {/* Pricing — white background */}
      <section className="py-24 px-4">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">Simple, honest pricing</h2>
            <p className="mt-6 text-navy-900/70 text-lg">Pick a plan and change it any time. No contracts.</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {(plans.data ?? []).map((plan) => {
              const popular = plan.classLimitPerMonth === null;
              return (
                <div key={plan.id} className={`rounded-3xl p-8 shadow-sm flex flex-col ${
                  popular
                    ? "border-2 border-gold-500 bg-white ring-1 ring-gold-500"
                    : "border border-gold-500/20 bg-white"
                }`}>
                  {popular && (
                    <div className="mb-4 inline-flex items-center gap-1 rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-navy-900 uppercase tracking-wider">
                      Most popular
                    </div>
                  )}
                  <h3 className="text-xl font-bold text-navy-900">{plan.name}</h3>
                  <p className="mt-4">
                    <span className="text-4xl font-extrabold text-navy-900">
                      {formatMoney(plan.priceMinor, plan.currency)}
                    </span>
                    <span className="text-sm text-navy-900/70 ml-1"> / {plan.intervalDays} days</span>
                  </p>
                  <p className="mt-6 text-sm text-navy-900/70 leading-relaxed">
                    {plan.classLimitPerMonth === null
                      ? "Unlimited classes per month"
                      : `${plan.classLimitPerMonth} classes per month`}
                  </p>
                  {plan.description && <p className="mt-4 text-sm text-navy-900/60">{plan.description}</p>}
                  <Link
                    to="/register"
                    className="mt-auto inline-flex items-center justify-center rounded-xl border border-gold-500 bg-gold-500 px-6 py-4 text-base font-semibold text-navy-900 hover:bg-gold-600 transition-colors"
                  >
                    Choose {plan.name}
                  </Link>
                </div>
              );
            })}
          </div>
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

      {/* Contact — navy background */}
      <section className="py-24 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-3xl border border-gold-500/30 bg-white/5 p-12 md:p-16 text-center">
            <h2 className="text-4xl font-bold tracking-tight text-white mb-6">Get in touch</h2>
            <p className="text-gold-300 text-lg mb-10 leading-relaxed">
              Have a question about memberships, classes or your account? We'd love to hear from you.
            </p>
            <form className="space-y-4 max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
              <Input label="Full name" placeholder="Your name" />
              <Input label="Email" type="email" placeholder="you@example.com" />
              <Input label="Message" placeholder="How can we help you?" />
              <Button variant="primary" className="w-full py-4">
                Send message
              </Button>
            </form>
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
