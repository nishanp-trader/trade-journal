import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <p>© {new Date().getFullYear()} Trade Journal. Build a process you can review.</p>
        <nav aria-label="Footer" className="flex gap-5">
          <Link className="transition hover:text-foreground" href="/login">Sign in</Link>
          <Link className="transition hover:text-foreground" href="/dashboard?demo=1">Try the demo</Link>
        </nav>
      </div>
    </footer>
  );
}
