// Shared building blocks, so every page looks and behaves the same.
import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { Alert as AlertIcon, Check } from "./icons";

// Join class names, skipping empty ones: cx("a", false && "b", "c") -> "a c"
export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// Visible keyboard focus ring, used on every interactive element.
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2";

const buttonStyles = {
  primary: "bg-accent text-white shadow-sm hover:bg-accent-hover",
  secondary: "border border-stone-300 bg-white text-stone-800 shadow-sm hover:bg-stone-50",
  ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
  danger: "text-red-700 hover:bg-red-50",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonStyles;
  loading?: boolean;
};

export function Button({ variant = "primary", loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-50",
        buttonStyles[variant],
        focusRing,
        className
      )}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

// Square button holding only an icon. `label` is read out by screen readers and shown on hover.
export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors",
        "hover:bg-stone-100 hover:text-stone-900 disabled:pointer-events-none disabled:opacity-30",
        focusRing,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

const fieldStyles = cx(
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm transition",
  "placeholder:text-stone-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
);

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(fieldStyles, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(fieldStyles, "resize-y", className)} {...props} />;
}

// A label with its input below it, and an optional hint.
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx("rounded-2xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]", className)}>
      {children}
    </div>
  );
}

// Card header: title, optional description, optional buttons on the right.
export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-base font-semibold text-stone-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

// Success or error message. role="status"/"alert" makes screen readers announce it.
export function Notice({ type, children }: { type: "success" | "error"; children: ReactNode }) {
  const success = type === "success";
  return (
    <div
      role={success ? "status" : "alert"}
      className={cx(
        "flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm",
        success ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"
      )}
    >
      {success ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("inline-block animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

// Grey placeholder block shown while data is loading.
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-md bg-stone-200/70", className)} />;
}

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-500">{icon}</div>
      <p className="font-medium text-stone-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-stone-500">{text}</p>
    </div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "accent"; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        tone === "accent" ? "bg-accent-soft text-accent" : "bg-stone-100 text-stone-600"
      )}
    >
      {children}
    </span>
  );
}

// Small number card for dashboards, e.g. "Total clicks: 200".
export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="px-3 py-3 sm:px-5 sm:py-4">
      <p className="text-xs text-stone-500 sm:text-sm">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-stone-900 tabular-nums sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-stone-500">{hint}</p>}
    </Card>
  );
}
