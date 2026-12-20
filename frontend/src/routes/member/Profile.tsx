import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Spinner } from "../../components/ui/Spinner";
import { fieldErrors } from "../../features/auth/schemas";
import { useMe } from "../../hooks/useMe";
import { api, errorMessage, unwrap } from "../../lib/api";
import { authClient } from "../../lib/authClient";
import { formatDate } from "../../lib/format";
import { refreshMe } from "../../lib/session";
import { toast } from "../../store/ui";

const nameSchema = z.object({ name: z.string().trim().min(1, "Enter your name").max(100) });

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().min(8, "Use at least 8 characters").max(128),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

function DetailsCard({ initialName, email }: { initialName: string; email: string }) {
  const [name, setName] = useState(initialName);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: async (value: string) => unwrap<unknown>(await api.v1.me.$patch({ json: { name: value } })),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = nameSchema.safeParse({ name });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    try {
      await save.mutateAsync(parsed.data.name);
      await refreshMe();
      toast.success("Your details were saved.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Card title="Your details">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <Input label="Email" value={email} disabled hint="Your email cannot be changed here." readOnly />
        <Button type="submit" loading={save.isPending} disabled={name.trim() === initialName}>
          Save changes
        </Button>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const [values, setValues] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: parsed.data.current,
        newPassword: parsed.data.next,
        revokeOtherSessions: true,
      });
      if (error) {
        toast.error(error.message || "Could not change your password.");
        return;
      }
      setValues({ current: "", next: "", confirm: "" });
      toast.success("Password changed. Other devices were signed out.");
    } catch {
      toast.error("Could not reach the server. Please try again in a moment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Change password" description="Other devices are signed out when you change it.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={values.current}
          onChange={(e) => setValues((v) => ({ ...v, current: e.target.value }))}
          error={errors.current}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          value={values.next}
          onChange={(e) => setValues((v) => ({ ...v, next: e.target.value }))}
          error={errors.next}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))}
          error={errors.confirm}
        />
        <Button type="submit" loading={saving}>
          Change password
        </Button>
      </form>
    </Card>
  );
}

export function Profile() {
  const { data: me, isLoading } = useMe();

  if (isLoading || !me) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Profile</h2>
        <p className="text-slate-600">
          Member since {formatDate(me.createdAt)} <Badge>{me.role}</Badge>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DetailsCard initialName={me.name} email={me.email} />
        <PasswordCard />
      </div>
    </div>
  );
}
