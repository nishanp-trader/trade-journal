import type { HTMLAttributes } from "react";

function part(slot: string, base: string) {
  return function Part({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
    return <div data-slot={slot} className={`${base} ${className}`} {...props} />;
  };
}

export const Card = part("card", "rounded-xl border border-border bg-card text-card-foreground shadow-sm");
export const CardHeader = part("card-header", "flex flex-col gap-1.5 p-5");
export const CardTitle = part("card-title", "font-semibold leading-none tracking-tight");
export const CardDescription = part("card-description", "text-sm text-muted-foreground");
export const CardContent = part("card-content", "px-5 pb-5");
export const CardFooter = part("card-footer", "flex items-center px-5 pb-5");
