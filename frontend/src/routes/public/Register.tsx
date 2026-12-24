import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { AuthCard } from "../../features/auth/AuthCard";
import { fieldErrors, registerSchema } from "../../features/auth/schemas";
import { authClient } from "../../lib/authClient";
import { toast } from "../../store/ui";

export function Register() {
  const [values, setValues] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const callbackURL = `${window.location.origin}/app`;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);

    try {
      const { error } = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        callbackURL,
      });
      if (error) {
        toast.error(error.message || "Could not create your account.");
        return;
      }
      setSentTo(parsed.data.email);
    } catch {
      toast.error("Could not reach the server. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!sentTo) return;
    const { error } = await authClient.sendVerificationEmail({ email: sentTo, callbackURL });
    if (error) toast.error(error.message || "Could not resend the email.");
    else toast.success("Verification email sent again.");
  }

  if (sentTo) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle={`We sent a verification link to ${sentTo}. Open it to activate your account, then sign in.`}
        footer={
          <Link to="/login" className="font-semibold text-gold-500 hover:underline">
            Go to sign in
          </Link>
        }
      >
        <Button variant="secondary" className="w-full" onClick={resend}>
          Resend email
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join in a minute. You will verify your email next."
      footer={
        <>
          Already a member?{" "}
          <Link to="/login" className="font-semibold text-gold-500 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Full name"
          autoComplete="name"
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          error={errors.name}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          error={errors.email}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          value={values.password}
          onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
          error={errors.password}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))}
          error={errors.confirm}
        />
        <Button type="submit" variant="navy" loading={loading} className="w-full">
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}

