import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { AuthCard } from "../../features/auth/AuthCard";
import { fieldErrors, forgotSchema } from "../../features/auth/schemas";
import { authClient } from "../../lib/authClient";
import { toast } from "../../store/ui";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);

    try {
      const { error } = await authClient.requestPasswordReset({
        email: parsed.data.email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        toast.error(error.message || "Could not send the reset email.");
        return;
      }
      setDone(true);
    } catch {
      toast.error("Could not reach the server. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  const footer = (
    <Link to="/login" className="font-semibold text-gold-500 hover:underline">
      Back to sign in
    </Link>
  );

  if (done) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle="If an account exists for that email, we have sent a link to reset your password."
        footer={footer}
      >
        <p className="text-sm text-navy-900">The link works for a limited time.</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a reset link."
      footer={footer}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <Button type="submit" variant="navy" loading={loading} className="w-full">
          Send reset link
        </Button>
      </form>
    </AuthCard>
  );
}

