import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { AuthCard } from "../../features/auth/AuthCard";
import { fieldErrors, loginSchema } from "../../features/auth/schemas";
import { authClient } from "../../lib/authClient";
import { homeFor, refreshMe, safeRedirect } from "../../lib/session";
import { toast } from "../../store/ui";

export function Login() {
  const router = useRouter();
  const search = useSearch({ strict: false }) as { redirect?: string };

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setNeedsVerification(false);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);

    try {
      const { error } = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
        callbackURL: `${window.location.origin}/app`,
      });

      if (error) {
        // 403 means the email is not verified yet; the API has just sent a fresh link
        if (error.status === 403) setNeedsVerification(true);
        else toast.error(error.message || "Could not sign in. Check your details and try again.");
        return;
      }

      const me = await refreshMe();
      if (!me) {
        toast.error("Signed in, but we could not load your profile. Please try again.");
        return;
      }
      router.history.push(safeRedirect(search.redirect) ?? homeFor(me));
    } catch {
      toast.error("Could not reach the server. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to manage your membership and bookings."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="font-semibold text-gold-500 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {needsVerification && (
          <div className="rounded-lg border border-navy-900 bg-white p-3 text-sm text-navy-900">
            Please verify your email first. We have just sent you a new verification link.
          </div>
        )}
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
          autoComplete="current-password"
          value={values.password}
          onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
          error={errors.password}
        />
        <div className="text-right text-sm">
          <Link to="/forgot-password" className="text-gold-500 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="navy" loading={loading} className="w-full">
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}


