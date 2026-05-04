import { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "outline";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export default function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  if (variant === "outline") {
    return (
      <button
        className={["btn-outline", `btn-outline-${size}`, className]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <button
      className={["btn-primary", `btn-primary-${size}`, className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <span>{children}</span>
    </button>
  );
}
