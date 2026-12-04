"use client";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";

type OptionProps = { value?: string | number; children?: ReactNode };
type Props = { id?: string; value?: string | number | null; onChange?: (event: { target: { value: string } }) => void; children: ReactNode; style?: React.CSSProperties; className?: string; "aria-label"?: string };
export default function Select({ id, value, onChange, children, style, className = "", ...props }: Props) {
  const options = Children.toArray(children).filter((child): child is ReactElement<OptionProps> => isValidElement<OptionProps>(child) && child.type === "option");
  return <SelectPrimitive.Root value={String(value ?? "")} onValueChange={(next) => onChange?.({ target: { value: next } })}>
    <SelectPrimitive.Trigger id={id} aria-label={props["aria-label"]} style={style} className={`inline-flex h-9 min-w-32 items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}>
      <SelectPrimitive.Value />
      <SelectPrimitive.Icon><ChevronDown aria-hidden size={14} className="text-muted-foreground" /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content position="popper" className="z-50 max-h-64 overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
        <SelectPrimitive.Viewport className="p-1">
        <SelectPrimitive.Group>{options.map((option, index) => { const itemValue = String(option.props.value ?? option.props.children); return <SelectPrimitive.Item key={option.key ?? `${itemValue}-${index}`} value={itemValue} className="relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"><span className="absolute left-2 flex size-3.5 items-center justify-center"><SelectPrimitive.ItemIndicator><Check /></SelectPrimitive.ItemIndicator></span><SelectPrimitive.ItemText>{option.props.children}</SelectPrimitive.ItemText></SelectPrimitive.Item>; })}</SelectPrimitive.Group>
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  </SelectPrimitive.Root>;
}
