import Link from "next/link";
import { ArrowRight, ArrowUpRight, BarChart3, BookOpen, Check, ClipboardList, ShieldCheck } from "lucide-react";
import SiteNavbar from "@/components/layout/site-navbar";
import SiteFooter from "@/components/layout/site-footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: ClipboardList,
    title: "Capture the whole trade",
    copy: "Keep your setup, risk, entry, exit, and notes together in one clear record.",
  },
  {
    icon: BarChart3,
    title: "Spot patterns over time",
    copy: "Review your results by setup, instrument, and session to understand your process.",
  },
  {
    icon: ShieldCheck,
    title: "Stay close to your rules",
    copy: "Track account limits and decisions so your review stays grounded in your plan.",
  },
];

const sampleTrades = [
  { pair: "XAUUSD", setup: "London breakout", result: "+$84.00", tone: "text-primary" },
  { pair: "EURUSD", setup: "Retest", result: "−$32.50", tone: "text-destructive" },
  { pair: "GBPUSD", setup: "Trend continuation", result: "+$61.25", tone: "text-primary" },
];

export default function TradeJournalLanding() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <SiteNavbar />

      <section className="relative mx-auto grid min-h-[680px] w-full max-w-7xl items-center gap-14 px-6 pb-20 pt-14 sm:px-10 lg:grid-cols-[.94fr_1.06fr] lg:gap-12 lg:pb-28 lg:pt-16">
        <div className="pointer-events-none absolute -left-48 top-10 size-[430px] rounded-full bg-primary/10 blur-[110px]" />
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
            <span className="size-1.5 rounded-full bg-primary" />
            A trading journal built around your process
          </div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.03] tracking-[-0.045em] sm:text-6xl lg:text-[4.5rem]">
            Make your next review your <span className="text-primary">best one yet.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Bring your trades, notes, and performance into one calm workspace. See what happened, learn from it, and keep building a process you can trust.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard?demo=1" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/10 transition hover:-translate-y-0.5 hover:bg-primary/90">
              Explore the demo <ArrowRight data-icon="inline-end" />
            </Link>
            <Link href="/signup" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card/60 px-5 text-sm font-semibold text-foreground transition hover:bg-accent">
              Create your journal <ArrowUpRight data-icon="inline-end" />
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {["Private journal", "Local-first data", "Review at your pace"].map((item) => (
              <span key={item} className="inline-flex items-center gap-2"><Check className="size-3.5 text-primary" aria-hidden="true" />{item}</span>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[600px] lg:ml-auto">
          <div className="pointer-events-none absolute -inset-5 rounded-[2rem] bg-primary/10 blur-3xl" />
          <Card className="relative overflow-hidden border-border/80 bg-card/95 shadow-2xl shadow-black/30">
            <CardHeader className="flex-row items-start justify-between gap-4 border-b border-border/70 p-5 sm:p-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-[.17em] text-muted-foreground">Journal overview</p>
                <CardTitle className="mt-2 text-xl">Your week, in context</CardTitle>
                <CardDescription className="mt-1">A sample view of your trading journal</CardDescription>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"><span className="size-1.5 rounded-full bg-primary" />Sample</span>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border/70 bg-background/70 p-3.5">
                  <p className="text-xs text-muted-foreground">Trades logged</p><p className="mt-2 text-2xl font-semibold tracking-tight">12</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/70 p-3.5">
                  <p className="text-xs text-muted-foreground">Plan followed</p><p className="mt-2 text-2xl font-semibold tracking-tight">83<span className="text-base text-muted-foreground">%</span></p>
                </div>
                <div className="col-span-2 rounded-xl border border-border/70 bg-background/70 p-3.5 sm:col-span-1">
                  <p className="text-xs text-muted-foreground">Reviews complete</p><p className="mt-2 text-2xl font-semibold tracking-tight">9<span className="text-base text-muted-foreground"> / 12</span></p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-border/70 bg-background/70 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-sm font-medium">Equity curve</p><p className="mt-1 text-xs text-muted-foreground">Example account · this week</p></div>
                  <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">Sample data</span>
                </div>
                <div className="mt-4 h-32 w-full">
                  <svg className="size-full overflow-visible" viewBox="0 0 520 128" preserveAspectRatio="none" role="img" aria-label="Illustrative upward and downward equity curve">
                    <defs><linearGradient id="equity-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity=".2" /><stop offset="100%" stopColor="var(--primary)" stopOpacity="0" /></linearGradient></defs>
                    {[24, 56, 88, 120].map((y) => <line key={y} x1="0" x2="520" y1={y} y2={y} stroke="currentColor" className="text-border" strokeDasharray="3 6" />)}
                    <path d="M0 104 C28 98 34 86 61 90 S97 105 121 82 S156 70 181 76 S219 59 242 67 S279 82 302 59 S342 53 364 61 S395 46 419 51 S458 37 481 43 S504 25 520 20 V128 H0 Z" fill="url(#equity-fill)" />
                    <path d="M0 104 C28 98 34 86 61 90 S97 105 121 82 S156 70 181 76 S219 59 242 67 S279 82 302 59 S342 53 364 61 S395 46 419 51 S458 37 481 43 S504 25 520 20" fill="none" stroke="var(--primary)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                    <circle cx="520" cy="20" r="4" fill="var(--primary)" />
                  </svg>
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-muted-foreground"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span></div>
              </div>

              <div className="mt-5">
                <div className="mb-3 flex items-center justify-between"><p className="text-sm font-medium">Recent trades</p><span className="text-xs text-muted-foreground">3 of 12</span></div>
                <div className="flex flex-col divide-y divide-border/70">
                  {sampleTrades.map((trade) => (
                    <div key={trade.pair} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><BookOpen className="size-4" aria-hidden="true" /></span><div className="min-w-0"><p className="text-sm font-semibold">{trade.pair}</p><p className="truncate text-xs text-muted-foreground">{trade.setup}</p></div></div>
                      <span className={`shrink-0 text-sm font-semibold tabular-nums ${trade.tone}`}>{trade.result}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xl sm:flex">
            <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary"><ShieldCheck className="size-4" aria-hidden="true" /></span>
            <div><p className="text-xs font-semibold">Your data, your pace</p><p className="mt-0.5 text-[11px] text-muted-foreground">Built for reflection, not pressure</p></div>
          </div>
        </div>
      </section>

      <section className="border-y border-border/70 bg-card/35">
        <div className="mx-auto max-w-7xl px-6 py-20 sm:px-10 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary">A better trading routine</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">More than a list of wins and losses.</h2>
            <p className="mt-4 leading-7 text-muted-foreground">A useful journal makes it easier to look back honestly. Keep the details together and give your future reviews something meaningful to work with.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, copy }, index) => (
              <Card key={title} className="bg-background/70 transition duration-200 hover:-translate-y-1 hover:border-primary/30">
                <CardHeader>
                  <span className="grid size-11 place-items-center rounded-xl border border-primary/15 bg-primary/10 text-primary"><Icon className="size-5" aria-hidden="true" /></span>
                  <p className="pt-3 text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">0{index + 1}</p>
                  <CardTitle className="text-lg">{title}</CardTitle>
                  <CardDescription className="text-sm leading-6">{copy}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-10 lg:py-24">
        <div className="grid gap-10 rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center lg:p-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary">Start with one review</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Build a record you can learn from.</h2>
            <p className="mt-4 leading-7 text-muted-foreground">Open the demo to see the journal in action, or create an account to start your own.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link href="/dashboard?demo=1" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">Open demo <ArrowRight data-icon="inline-end" /></Link>
            <Link href="/signup" className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-background/70 px-5 text-sm font-semibold text-foreground transition hover:bg-accent">Sign up</Link>
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground">Trade Journal is a record-keeping and review tool, not financial advice.</p>
      </section>

      <SiteFooter />
    </main>
  );
}
