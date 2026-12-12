import { cn } from "@/shared/lib/utils";

const field =
  "w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(field, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(field, className)} {...props} />;
}

// native select styled like shadcn (no extra JS)
export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(field, "h-10 [&>option]:bg-card", className)} {...props} />;
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("block space-y-1.5 text-sm font-medium [&>span]:text-muted-foreground", className)} {...props} />;
}
