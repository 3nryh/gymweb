import { cn } from "../../lib/cn";

export function UserAvatar({
  name,
  email,
  className,
}: {
  name?: string;
  email?: string;
  className?: string;
}) {
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : email
    ? email[0].toUpperCase()
    : "?";

  return (
    <span className={cn("flex items-center justify-center rounded-full bg-gold-500 text-navy-900 text-xs font-semibold", className)}>
      {initials}
    </span>
  );
}
