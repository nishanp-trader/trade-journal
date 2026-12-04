import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5 text-foreground sm:px-10">
      <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight">
        <span className="grid size-9 place-items-center rounded-xl bg-primary font-black text-primary-foreground">T</span>
        Trade Journal
      </Link>
      <nav className="flex items-center gap-3">
        <Link href="/login" className="rounded-lg px-4 py-2 text-sm text-muted-foreground transition hover:text-foreground">Log in</Link>
        <Link href="/signup" className="hidden rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:text-foreground sm:inline-flex">Create account</Link>
        <Link href="/dashboard?demo=1" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">Try the demo</Link>
      </nav>
    </header>
  );
}
