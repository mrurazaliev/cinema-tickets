import { Card } from "@/shared/ui/card";

// centered card used by login and register pages
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4">
      <Card className="w-full max-w-sm space-y-6 p-8 shadow-[0_20px_80px_-20px_oklch(0.8_0.16_75/25%)]">
        <h1 className="text-center font-display text-3xl font-bold uppercase tracking-wide">{title}</h1>
        {children}
      </Card>
    </main>
  );
}
