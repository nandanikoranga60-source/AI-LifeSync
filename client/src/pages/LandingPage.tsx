import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Activity,
  Salad,
  UtensilsCrossed,
  ListChecks,
  ShieldAlert,
  MessageCircleHeart,
  Moon,
  Footprints,
  Sparkles,
  Star,
  ArrowRight,
  ShieldCheck,
  FlaskConical,
  Lock,
  LineChart,
  ChevronDown,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';

const TRUST = [
  { icon: FlaskConical, label: 'Evidence-informed' },
  { icon: ShieldCheck, label: 'Not a diagnosis' },
  { icon: Lock, label: 'Private by design' },
  { icon: Sparkles, label: 'Explained simply' },
];

const BENEFITS = [
  {
    icon: Activity,
    title: 'See your wellness age',
    body: 'Understand how your daily habits are really aging your body — distilled into one clear number.',
  },
  {
    icon: ListChecks,
    title: 'Know exactly what to change',
    body: 'Personalized, evidence-based habits ranked by the impact they’ll have on your health.',
  },
  {
    icon: LineChart,
    title: 'Track your progress',
    body: 'Watch your score climb and your wellness age drop as your routine gets healthier.',
  },
];

const FEATURES = [
  { icon: Activity, title: 'Wellness Age Estimator', body: 'A lifestyle-based wellness age with a plain-English breakdown of what moves it.' },
  { icon: Salad, title: 'Nutrition Analyzer', body: 'Log foods and see calories plus 12 nutrients against your recommended daily values.' },
  { icon: UtensilsCrossed, title: 'AI Diet Planner', body: 'Meals tuned to your goals, conditions, shift and nutrient deficiencies.' },
  { icon: ListChecks, title: 'Habit Generator', body: 'Small, achievable habits with a reason, difficulty and expected benefit.' },
  { icon: ShieldAlert, title: 'Deficiency Detection', body: 'Flags likely gaps in protein, iron, vitamin D and more — with foods to close them.' },
  { icon: MessageCircleHeart, title: 'AI Health Coach', body: 'Daily motivation and weekly summaries that explain your numbers — never a diagnosis.' },
];

const STEPS = [
  { n: '01', title: 'Share your habits', body: 'A quick, private profile — sleep, activity, nutrition, stress and more.' },
  { n: '02', title: 'Get your insights', body: 'Your wellness age, health score, and exactly where you can improve.' },
  { n: '03', title: 'Build better routines', body: 'Personalized habits and a coach that keeps you consistent over time.' },
];

const TESTIMONIALS = [
  { quote: 'AI LifeSync made my health finally make sense. Seeing my wellness age drop kept me going for months.', name: 'Maya R.', role: 'Product designer' },
  { quote: 'The habit suggestions are tiny but they stick. My sleep and energy are genuinely better.', name: 'Daniel K.', role: 'Software engineer' },
  { quote: 'I love that it explains everything in plain English instead of scary numbers. Feels supportive.', name: 'Priya S.', role: 'Nurse practitioner' },
];

const ARTICLES = [
  { tag: 'Sleep', icon: Moon, title: 'Why sleep is your health superpower', excerpt: 'How a consistent 7–9 hours reshapes recovery, metabolism and mood.' },
  { tag: 'Longevity', icon: Sparkles, title: 'Small habits, big longevity gains', excerpt: 'The compounding power of tiny, consistent changes over time.' },
  { tag: 'Wellness age', icon: Activity, title: 'Understanding your wellness age', excerpt: 'What the number really means — and, just as importantly, what it doesn’t.' },
];

const FAQS = [
  {
    q: 'Is this a real biological age test?',
    a: 'No. AI LifeSync estimates a lifestyle-based “wellness age” from your habits. It’s an educational estimate — not a clinical biological-age measurement, diagnosis, or medical advice.',
  },
  {
    q: 'How is my wellness age calculated?',
    a: 'A transparent model weighs each lifestyle factor (BMI, sleep, activity, nutrition, stress, and optional blood pressure and glucose) and shows exactly how many years each one adds or removes.',
  },
  {
    q: 'What happens to my data?',
    a: 'The wellness-age estimate runs as a stateless calculation — nothing is stored to use it. Account data is protected with modern security practices.',
  },
  {
    q: 'Is it free to try?',
    a: 'Yes. You can estimate your wellness age in under two minutes without creating an account.',
  },
];

function HeroVisual() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
      className="relative"
    >
      <Card glow className="p-7">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-ink-500 dark:text-ink-400">Your wellness age</p>
            <p className="mt-1 text-5xl font-bold text-brand-600 dark:text-brand-400">
              <AnimatedNumber value={29} />
            </p>
            <p className="text-sm text-ink-500 dark:text-ink-400">Actual age 34 · 5 years younger</p>
          </div>
          <ProgressRing value={82} size={104} color="#10b981">
            <div>
              <p className="text-2xl font-bold text-ink-900 dark:text-white">
                <AnimatedNumber value={82} />
              </p>
              <p className="text-[11px] font-medium text-ink-500 dark:text-ink-400">score</p>
            </div>
          </ProgressRing>
        </div>
        <div className="mt-6 space-y-3">
          {[
            { icon: Moon, label: 'Sleep', value: 86 },
            { icon: UtensilsCrossed, label: 'Nutrition', value: 74 },
            { icon: Footprints, label: 'Activity', value: 91 },
          ].map((row) => (
            <div key={row.label}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-ink-600 dark:text-ink-300">
                  <row.icon className="h-4 w-4 text-brand-500" /> {row.label}
                </span>
                <span className="font-semibold text-ink-900 dark:text-white">{row.value}</span>
              </div>
              <div className="h-2 rounded-full bg-ink-200 dark:bg-ink-800">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${row.value}%` }}
                  transition={{ duration: 0.9, delay: 0.4 }}
                  className="h-2 rounded-full bg-gradient-to-r from-brand-500 to-secondary-500"
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </motion.div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-ink-200 py-2 dark:border-ink-800">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 py-4 text-left"
        aria-expanded={open}
      >
        <span className="font-semibold text-ink-900 dark:text-white">{q}</span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <motion.div
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.25 }}
        className="overflow-hidden"
      >
        <p className="pb-4 text-ink-600 dark:text-ink-300">{a}</p>
      </motion.div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
        {eyebrow}
      </span>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 md:text-4xl dark:text-white">
        {title}
      </h2>
      {subtitle ? <p className="mt-3 text-ink-600 dark:text-ink-300">{subtitle}</p> : null}
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-full bg-ink-50 dark:bg-ink-950">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mesh pointer-events-none absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-2 md:items-center md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-900/40 dark:text-brand-300">
              <Sparkles className="h-4 w-4" /> Predict. Personalize. Prevent.
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-ink-900 md:text-6xl dark:text-white">
              Health, powered by{' '}
              <span className="bg-gradient-to-r from-brand-600 to-secondary-500 bg-clip-text text-transparent">
                your habits
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-ink-600 dark:text-ink-300">
              AI LifeSync turns your everyday habits into a clear wellness age and a personalized
              plan — supporting better health, one small change at a time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/wellness-age">
                <Button variant="gradient" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Estimate my wellness age
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="outline" size="lg">
                  Create free account
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-xs text-ink-500 dark:text-ink-400">
              No credit card · Under 2 minutes · Educational tool, not medical advice.
            </p>
          </motion.div>

          <HeroVisual />
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-ink-200 bg-white dark:border-ink-800 dark:bg-ink-900">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-6 sm:grid-cols-4">
          {TRUST.map((t) => (
            <div key={t.label} className="flex items-center justify-center gap-2 text-sm font-medium text-ink-600 dark:text-ink-300">
              <t.icon className="h-5 w-5 text-brand-600 dark:text-brand-400" />
              {t.label}
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeading
          eyebrow="Why AI LifeSync"
          title="A smarter way to understand your health"
          subtitle="Not another tracker full of numbers — a clear picture and a plan you can act on."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {BENEFITS.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <Card interactive className="h-full">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                  <b.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-ink-900 dark:text-white">{b.title}</h3>
                <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{b.body}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-ink-200 bg-white dark:border-ink-800 dark:bg-ink-900">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <SectionHeading eyebrow="The platform" title="Everything in one place" subtitle="Six connected tools that turn your data into small, doable actions." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
              >
                <Card interactive className="h-full">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500/15 to-secondary-500/15 text-brand-600 dark:text-brand-400">
                    <feature.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink-900 dark:text-white">{feature.title}</h3>
                  <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{feature.body}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
              How it works
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink-900 md:text-4xl dark:text-white">
              From habits to a clear plan in three steps
            </h2>
            <div className="mt-8 space-y-6">
              {STEPS.map((step) => (
                <div key={step.n} className="flex gap-4">
                  <span className="text-sm font-bold text-brand-600 dark:text-brand-400">{step.n}</span>
                  <div>
                    <h3 className="font-semibold text-ink-900 dark:text-white">{step.title}</h3>
                    <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/wellness-age" className="mt-8 inline-block">
              <Button variant="gradient" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Try it now
              </Button>
            </Link>
          </div>
          <div className="mesh grid-lines rounded-3xl border border-ink-200 p-8 dark:border-ink-800">
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="reviews" className="border-y border-ink-200 bg-white dark:border-ink-800 dark:bg-ink-900">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <SectionHeading eyebrow="Loved by members" title="People building healthier routines" />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <Card className="flex h-full flex-col">
                  <div className="flex gap-0.5 text-warning">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star key={s} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-4 flex-1 text-ink-700 dark:text-ink-200">“{t.quote}”</p>
                  <div className="mt-5 flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-secondary-500 text-sm font-semibold text-white">
                      {t.name.split(' ').map((p) => p[0]).join('')}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink-900 dark:text-white">{t.name}</p>
                      <p className="text-xs text-ink-500 dark:text-ink-400">{t.role}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Health library */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeading eyebrow="Health library" title="Learn as you go" subtitle="Short, practical reads to help you understand your health." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {ARTICLES.map((article, i) => (
            <motion.a
              key={article.title}
              href="#"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="group overflow-hidden rounded-2xl border border-ink-200/80 bg-white shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 dark:border-white/[0.08] dark:bg-ink-900"
            >
              <div className="mesh relative grid h-32 place-items-center bg-brand-50 dark:bg-brand-900/20">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/80 text-brand-600 shadow-sm dark:bg-ink-900/70 dark:text-brand-300">
                  <article.icon className="h-6 w-6" />
                </span>
              </div>
              <div className="p-5">
                <span className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
                  {article.tag}
                </span>
                <h3 className="mt-2 text-base font-semibold text-ink-900 dark:text-white">
                  {article.title}
                </h3>
                <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{article.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 group-hover:gap-2 dark:text-brand-400">
                  Read more <ArrowRight className="h-4 w-4 transition-all" />
                </span>
              </div>
            </motion.a>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-6 py-20">
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        <div className="mt-10">
          {FAQS.map((faq) => (
            <FaqItem key={faq.q} q={faq.q} a={faq.a} />
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 to-secondary-500 px-8 py-14 text-center shadow-[var(--shadow-glow)]">
          <div className="pointer-events-none absolute inset-0 opacity-20">
            <div className="absolute -top-10 left-10 h-40 w-40 rounded-full bg-white/40 blur-2xl" />
            <div className="absolute bottom-0 right-16 h-40 w-40 rounded-full bg-white/30 blur-2xl" />
          </div>
          <h2 className="relative text-3xl font-bold text-white">Start your free wellness check</h2>
          <p className="relative mx-auto mt-3 max-w-md text-white/85">
            See your wellness age in under two minutes — no sign-up required.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/wellness-age">
              <Button size="lg" className="bg-white text-brand-700 hover:bg-ink-100">
                Estimate my wellness age
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="lg" variant="outline" className="border-white/60 text-white hover:bg-white/10">
                Create account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
