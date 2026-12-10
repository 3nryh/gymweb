import { Link, useSearch } from "@tanstack/react-router";
import { buttonStyles } from "../../components/ui/Button";
import { AuthCard } from "../../features/auth/AuthCard";

/**
 * The API verifies the token when the user clicks the email link, then redirects here.
 * On failure it adds ?error=... to the URL.
 */
export function VerifyEmail() {
  const search = useSearch({ strict: false }) as { error?: string };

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

  return (
    <AuthCard title="Email verified 🎉" subtitle="Your account is active. You can sign in now.">
      <Link to="/login" className={`${buttonStyles("primary")} w-full`}>
        Sign in
      </Link>
    </AuthCard>
  );
}
