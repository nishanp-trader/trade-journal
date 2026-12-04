import type { HTMLAttributes, LabelHTMLAttributes } from "react";

type DivProps = HTMLAttributes<HTMLDivElement>;
export function FieldGroup({ className = "", ...props }: DivProps) {
  return <div data-slot="field-group" className={`@container/field-group flex flex-col gap-4 ${className}`} {...props} />;
}
export function Field({ className = "", ...props }: DivProps) {
  return <div data-slot="field" className={`flex min-w-0 flex-col gap-2 ${className}`} {...props} />;
}
export function FieldLabel({ className = "", ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label data-slot="field-label" className={`text-sm font-medium text-foreground ${className}`} {...props} />;
}
export function FieldDescription({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="field-description" className={`text-xs leading-relaxed text-muted-foreground ${className}`} {...props} />;
}
export function FieldSet({ className = "", ...props }: HTMLAttributes<HTMLFieldSetElement>) {
  return <fieldset data-slot="field-set" className={`flex min-w-0 flex-col gap-4 border-0 p-0 ${className}`} {...props} />;
}
export function FieldLegend({ className = "", ...props }: HTMLAttributes<HTMLLegendElement>) {
  return <legend data-slot="field-legend" className={`mb-1 text-base font-semibold text-foreground ${className}`} {...props} />;
}
