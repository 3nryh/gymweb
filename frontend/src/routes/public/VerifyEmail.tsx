import { useEffect } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { buttonStyles } from "../../components/ui/Button";
import { AuthCard } from "../../features/auth/AuthCard";
import { useMe } from "../../hooks/useMe";

export function VerifyEmail() {
  const search = useSearch({ strict: false }) as { error?: string };
  const { data: me } = useMe();

  useEffect(() => {
    if (!search.error && me) {
      window.location.assign("/app");
    }
  }, [me, search.error]);

  if (search.error) {
    return (
      <AuthCard
        title="Link not valid"
        subtitle="This verification link is invalid or has expired. Sign in and we will send you a new one."
      >
        <Link to="/login" className={`${buttonStyles("primary")} w-full`}>
          Go to sign in
        </Link>
      </AuthCard>
    );
  }

  if (me) {
    return <AuthCard title="Email verified 🎉" subtitle="Redirecting to your dashboard...">
      <div className="flex justify-center py-2">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    </AuthCard>;
  }

  return (
    <AuthCard title="Email verified" subtitle="Your account is active. Please sign in to continue.">
      <Link to="/login" className={`${buttonStyles("primary")} w-full`}>
        Sign in
      </Link>
    </AuthCard>
  );
}
