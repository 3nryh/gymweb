import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { buttonStyles } from "../../components/ui/Button";
import { MuscleMap } from "../../components/visuals/MuscleMap";
import { API_URL } from "../../lib/config";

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
  const [galleryPhotos, setGalleryPhotos] = useState<Array<{ id: string; url: string; caption?: string | null; alt?: string | null }>>([]);

  useEffect(() => {
    fetch(`${API_URL}/v1/gallery`)
      .then((r) => r.json())
      .then((data) => setGalleryPhotos(data.data ?? []))
      .catch(() => {});
  }, []);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [itemsPerSlide, setItemsPerSlide] = useState(3);

  useEffect(() => {
    const update = () => setItemsPerSlide(window.innerWidth < 640 ? 1 : 3);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const totalSlides = Math.max(1, Math.ceil(galleryPhotos.length / itemsPerSlide));
  const visiblePhotos = galleryPhotos.slice(currentSlide * itemsPerSlide, (currentSlide + 1) * itemsPerSlide);

  const nextSlide = () => setCurrentSlide((s) => (s + 1) % totalSlides);
  const prevSlide = () => setCurrentSlide((s) => (s - 1 + totalSlides) % totalSlides);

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
{/* Hero - treadmill image over navy with gold accents */}
      <section className="relative overflow-hidden bg-navy-900 py-24 md:py-36 px-4">
        <img
          src="https://images.unsplash.com/photo-1786204413545-cc7f6d87a112?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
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
              Start training - Create account
            </Link>
            <Link to="/plans" className={buttonStyles("secondary", "lg")}>
              View membership plans
            </Link>
          </div>
        </div>
      </section>

      {/* What we offer - professional feature grid */}
      <section className="py-28 px-4 bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 rounded-full bg-gold-500/10 px-6 py-2 mb-6 border border-gold-500/20 text-gold-300 text-sm font-medium uppercase tracking-wider">
              <span className="text-gold-400">★</span> Our services
            </div>
            <h2 className="text-5xl font-extrabold tracking-tight sm:text-6xl">
              Everything you need to<br />
              <span className="text-gold-400">train like a pro</span>
            </h2>
            <p className="mt-8 text-xl text-white/70 max-w-2xl mx-auto leading-relaxed">
              From your first class to your next personal record, HBstudio gives you the tools, schedule,
              and support to stay consistent - no guesswork, no hidden fees.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Class Booking",
                text: "Browse the live schedule, filter by muscle or trainer, and reserve your spot in seconds. Join the waitlist when a class fills up.",
                number: "01",
                detail: "Book up to 14 days ahead",
              },
              {
                title: "Workout Tracking",
                text: "Log every set, rep, and weight. Watch your strength curve climb over time with weekly volume and personal records.",
                number: "02",
                detail: "Unlimited exercise logs",
              },
              {
                title: "Progress Charts",
                text: "Visual weekly volume, exercise progress, and personal records at a glance. See what's working and what's not.",
                number: "03",
                detail: "12-week volume trends",
              },
              {
                title: "QR Check-in",
                text: "Scan the front-desk QR code to check in when you arrive. Each check-in keeps your visit streak alive.",
                number: "04",
                detail: "Instant check-in",
              },
              {
                title: "Membership Plans",
                text: "Flexible plans that fit how often you train. Switch or renew anytime from your dashboard - no contracts.",
                number: "05",
                detail: "Cancel anytime",
              },
              {
                title: "Expert Trainers",
                text: "Certified trainers guide your form and programming so you train safely and get results faster.",
                number: "06",
                detail: "Form guidance included",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="group relative rounded-3xl border border-gold-500/20 bg-white/5 p-8 hover:border-gold-500/50 hover:bg-white/10 transition-all duration-300"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-500 text-navy-900 text-sm font-bold mb-6 group-hover:bg-gold-400 transition-colors">
                  {item.number}
                </div>
                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-gold-400 transition-colors">
                  {item.title}
                </h3>
                <p className="text-white/60 text-sm leading-relaxed mb-4">
                  {item.text}
                </p>
                <div className="flex items-center gap-1 text-xs font-medium text-gold-400">
                  <span className="text-gold-300">{item.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Muscle map - explore muscle groups */}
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

      {/* How it works - light background */}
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

      {/* Gallery - real gym photos (linear carousel) */}
      <section className="py-24 px-4 bg-white">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold tracking-tight text-navy-900">Inside HBstudio</h2>
            <p className="mt-6 text-navy-900/70 text-lg">Real spaces, real equipment, real results.</p>
          </div>

          <div className="relative">
            {/* Image track - horizontal line */}
            <div className="flex gap-4 overflow-x-auto pb-6 snap-x snap-mandatory scrollbar-hide -mx-4">
              {visiblePhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="snap-start shrink-0 w-64 h-64 md:w-80 md:h-80 rounded-3xl overflow-hidden border border-gold-500/20 bg-white shadow-sm group hover:shadow-gold-500/20 transition-all duration-300 flex-shrink-0"
                >
                  <img
                    src={photo.url}
                    alt={photo.alt ?? photo.caption ?? "Gym photo"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  {photo.caption && (
                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-navy-900/90 to-transparent">
                      <p className="text-sm font-medium text-white">{photo.caption}</p>
                    </div>
                  )}
                </div>
              ))}
              {galleryPhotos.length === 0 && (
                <div className="snap-start shrink-0 w-64 h-64 md:w-80 md:h-80 rounded-3xl border border-navy-900/20 bg-navy-900/5 flex items-center justify-center text-navy-900/50 flex-shrink-0">
                  No photos yet
                </div>
              )}
            </div>

            {/* Controls below the images */}
            <div className="flex flex-col items-center gap-4">
              <div className="flex gap-1" aria-label="Gallery slides">
                {Array.from({ length: totalSlides }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentSlide(i)}
                    className={`h-2 w-2 rounded-full transition-colors ${i === currentSlide ? "bg-gold-500" : "bg-navy-900/20"}`}
                    aria-current={i === currentSlide}
                  />
                ))}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={prevSlide}
                  disabled={galleryPhotos.length === 0}
                  className="rounded-lg p-3 bg-white border border-navy-900/10 text-navy-900 hover:bg-gold-500 hover:text-navy-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true">‹ Prev</span>
                </button>
                <button
                  onClick={nextSlide}
                  disabled={galleryPhotos.length === 0}
                  className="rounded-lg p-3 bg-white border border-navy-900/10 text-navy-900 hover:bg-gold-500 hover:text-navy-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true">Next ›</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social proof / testimonials - navy background */}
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

      {/* Stats band - navy background */}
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

      {/* CTA + footer merged - navy */}
      <footer className="py-20 px-4 border-t border-gold-500 bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-3 lg:gap-16">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
                <span className="font-bold text-white text-xl">HBstudio</span>
              </div>
              <p className="text-white/60 text-sm leading-relaxed">
                Your membership, class bookings and workout history in one place. Built for the way you actually train.
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-gold-400">Quick links</h3>
              <nav className="flex flex-col gap-3">
                <Link to="/" className="w-fit text-sm text-white/80 hover:text-gold-400 transition-colors">Home</Link>
                <Link to="/about" className="w-fit text-sm text-white/80 hover:text-gold-400 transition-colors">About us</Link>
                <Link to="/plans" className="w-fit text-sm text-white/80 hover:text-gold-400 transition-colors">Plans</Link>
                <Link to="/contact" className="w-fit text-sm text-white/80 hover:text-gold-400 transition-colors">Contact</Link>
                <Link to="/login" className="w-fit text-sm text-white/80 hover:text-gold-400 transition-colors">Sign in</Link>
              </nav>
            </div>
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-gold-400">Get started</h3>
              <div className="mt-4 flex flex-col gap-3">
                <Link to="/register" className={buttonStyles("primary", "md")}>
                  Create account - Start training
                </Link>
                <Link to="/plans" className={buttonStyles("secondary", "md")}>
                  View membership plans
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
