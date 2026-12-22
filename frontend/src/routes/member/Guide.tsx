import { Link, useNavigate } from "@tanstack/react-router";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

const GUIDE_SEEN_KEY = "hb_guide_seen";

const GUIDE_SECTIONS = [
  {
    title: "Getting started",
    steps: [
      "Sign up with your email and verify it when the link arrives.",
      "Pick a plan (Basic, Plus or Elite) that fits how often you train.",
      "Browse Classes and book your first session.",
      "Check in at the front desk with the QR code on your first visit.",
    ],
  },
  {
    title: "Booking a class",
    steps: [
      "Open Classes, filter by muscle, difficulty or time.",
      "Tap a class you like and hit Book.",
      "If the class is full, join the waitlist and you'll be promoted when a spot frees up.",
      "You can cancel anytime more than 2 hours before the class starts.",
    ],
  },
  {
    title: "Logging workouts",
    steps: [
      "Open Workouts > Exercise library and pick an exercise.",
      "Fill in your sets, reps and weight for each set.",
      "Use the Muscle Map to find exercises by body part.",
      "Log all workouts to keep your streak and progress data accurate.",
    ],
  },
  {
    title: "Tracking progress",
    steps: [
      "Open Progress to see weekly volume and your personal records.",
      "Pick an exercise and a metric (heaviest weight, e1RM or volume) to chart it.",
      "Check in regularly so your gym visit streak updates.",
    ],
  },
  {
    title: "Billing and renewals",
    steps: [
      "Open Billing to see your plan, renewals and payment history.",
      "Switch plans or renew anytime from this page.",
      "Check status returns a friendly message if your payment is pending.",
    ],
  },
  {
    title: "Check-in and QR",
    steps: [
      "Open Check-in and scan the QR code at the front desk.",
      "Each check-in keeps your visit streak alive.",
      "You can also check in manually if the QR scanner is unavailable.",
    ],
  },
  {
    title: "Notifications and messages",
    steps: [
      "New bookings, waitlist promotions and payment updates appear in Notifications.",
      "The bell in the top bar shows unread counts.",
      "Admins reply to contact messages and mark them read.",
    ],
  },
];

export function Guide() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Guide</h2>
        <p className="text-slate-600">Everything you need to know to get the most out of HBstudio.</p>
      </div>

      {GUIDE_SECTIONS.map((section) => (
        <Card key={section.title} title={section.title}>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {section.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Card>
      ))}

      <Card title="Still need help?" description="Email us and we will get back to you.">
        <p className="text-sm text-slate-700">
          Reach out at{" "}
          <a href="mailto:henrysmart7878@gmail.com" className="font-medium text-brand-700 hover:underline">
            henrysmart7878@gmail.com
          </a>{" "}
          or use the Contact page.
        </p>
        <Link to="/contact" className="mt-4 inline-block">
          <Button>Contact us</Button>
        </Link>
      </Card>

      <Button
        className="w-full"
        onClick={() => {
          localStorage.setItem(GUIDE_SEEN_KEY, "true");
          void navigate({ to: "/app" });
        }}
      >
        Done — go to dashboard
      </Button>
    </div>
  );
}
