import { Link, useRouter, useSearch } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { AuthCard } from "../../features/auth/AuthCard";
import { fieldErrors, resetSchema } from "../../features/auth/schemas";
import { authClient } from "../../lib/authClient";
import { toast } from "../../store/ui";

export function ResetPassword() {
  const router = useRouter();
  // The API redirects here as /reset-password?token=... (or ?error=INVALID_TOKEN)
  const search = useSearch({ strict: false }) as { token?: string; error?: string };

  const [values, setValues] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (!search.token || search.error) {
    return (
      <AuthCard
        title="Link not valid"
        subtitle="This password reset link is invalid or has expired."
      >
        <Link to="/forgot-password" className={`${buttonStyles("primary")} w-full`}>
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  const token = search.token;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    const parsed = resetSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);

    try {
      const { error } = await authClient.resetPassword({
        newPassword: parsed.data.password,
        token,
      });
      if (error) {
        toast.error(error.message || "Could not reset your password. Request a new link.");
        return;
      }
      toast.success("Password updated. You can sign in now.");
      router.history.push("/login");
    } catch {
      toast.error("Could not reach the server. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Choose a new password" subtitle="Pick something you have not used before.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          value={values.password}
          onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
          error={errors.password}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))}
          error={errors.confirm}
        />
        <Button type="submit" loading={loading} className="w-full">
          Update password
        </Button>
      </form>
    </AuthCard>
  );
}
