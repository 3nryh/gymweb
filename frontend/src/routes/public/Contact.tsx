import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button, buttonStyles } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Textarea } from "../../components/ui/Textarea";
import { fieldErrors } from "../../features/auth/schemas";
import { api, unwrap } from "../../lib/api";
import { errorMessage } from "../../lib/api";
import { toast } from "../../store/ui";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(200),
  message: z.string().trim().min(10, "Write at least a few words").max(2000),
});

export function Contact() {
  const [values, setValues] = useState({ name: "", email: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const send = useMutation({
    mutationFn: async (body: { name: string; email: string; message: string; website: string }) =>
      unwrap<{ received: true }>(await api.v1.contact.$post({ json: body })),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    try {
      await send.mutateAsync({ ...parsed.data, website: values.website });
      setSent(true);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-5xl" aria-hidden="true">
          ✅
        </p>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Message sent</h1>
        <p className="mt-2 text-slate-600">Thanks for getting in touch. We will reply by email soon.</p>
        <Link to="/" className={`${buttonStyles("primary")} mt-6`}>
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Contact us</h1>
      <p className="mt-2 text-slate-600">Questions about plans, classes or your account? Send us a message.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <Input
          label="Your name"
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
        <Textarea
          label="Message"
          value={values.message}
          onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
          error={errors.message}
        />

        {/* Honeypot: hidden from people, bots tend to fill it in */}
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label>
            Leave this empty
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.website}
              onChange={(e) => setValues((v) => ({ ...v, website: e.target.value }))}
            />
          </label>
        </div>

        <Button type="submit" loading={send.isPending} className="w-full">
          Send message
        </Button>
      </form>
    </div>
  );
}
