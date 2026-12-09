import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "The Brew Guide",
  description:
    "Six brews we keep coming back to, the recipes we dial in, and what makes a coffee shop worth lingering in.",
};

type Brew = {
  name: string;
  tagline: string;
  moment: string;
  recipe: { ratio: string; grind: string; water: string; time: string };
  notes: string[];
  desc: string;
  barista: string;
};

const brews: Brew[] = [
  {
    name: "Espresso",
    tagline: "The heartbeat of every café",
    moment: "Dawn shot",
    recipe: { ratio: "1:2 — 18g in, 36g out", grind: "Fine, like table salt", water: "93°C", time: "25–30 sec" },
    notes: ["Intense", "Syrupy", "Hazelnut crema"],
    desc: "Nine bars of pressure, eighteen grams of finely ground beans, and absolutely nowhere to hide. A great espresso is the truest expression of a roast — bittersweet, full-bodied, finished with a crema that clings to the spoon.",
    barista: "Watch the pour: a slow, honey-thick stream that turns blonde near the end means your grind and dose are dialed in.",
  },
  {
    name: "Pour-Over",
    tagline: "Patience in a paper cone",
    moment: "Slow morning",
    recipe: { ratio: "1:16 — 20g coffee, 320g water", grind: "Medium", water: "94°C", time: "3–4 min" },
    notes: ["Bright", "Clean", "Floral"],
    desc: "A slow spiral of water over a paper filter, blooming the grounds for thirty seconds before the real pour begins. Pour-over rewards attention — it lifts the citrus, berry, and tea-like notes that espresso steamrolls past.",
    barista: "Pour in gentle concentric circles and keep the bed flat. A sunken crater in the middle is a sign you rushed it.",
  },
  {
    name: "French Press",
    tagline: "The reader's companion",
    moment: "Rainy afternoon",
    recipe: { ratio: "1:15 — 30g coffee, 450g water", grind: "Coarse, like sea salt", water: "96°C", time: "4 min steep" },
    notes: ["Heavy", "Rich", "Rustic"],
    desc: "Full immersion, a metal mesh, no paper to steal the oils. The result is a thick, velvety cup built for a long chapter. Coarse grind, four minutes, then press slowly and pour it all out — never let it sit on the grounds.",
    barista: "Break the crust at four minutes, skim the foam, and press with the flat of your palm. Patience tastes better than muscle.",
  },
  {
    name: "Cold Brew",
    tagline: "Summer, distilled",
    moment: "Sun's out",
    recipe: { ratio: "1:8 — 100g coffee, 800g water", grind: "Extra coarse", water: "Cold, overnight", time: "12–18 hrs" },
    notes: ["Smooth", "Sweet", "Low-acid"],
    desc: "Time does the work heat usually would. Steeped cold and slow, it trades sharp acidity for chocolate-smooth sweetness. This is the brew for unhurried mornings on a sunlit balcony with yesterday's unfinished essay.",
    barista: "Brew it as a concentrate and cut it with water or milk to taste. Stronger steeps keep for a week in the fridge.",
  },
  {
    name: "AeroPress",
    tagline: "The traveller's secret",
    moment: "On the move",
    recipe: { ratio: "1:14 — 15g coffee, 210g water", grind: "Medium-fine", water: "88°C", time: "1.5 min" },
    notes: ["Sweet", "Forgiving", "Versatile"],
    desc: "A plunger, a paper filter, and a minute of your morning. Hard to get wrong and easy to fall in love with — it brews clean like a pour-over but bold like an espresso, and it cleans up in a single satisfying push.",
    barista: "Try it inverted: steep upside-down, cap it, flip onto the cup, and plunge. Slightly cooler water keeps the sweetness in.",
  },
  {
    name: "Moka Pot",
    tagline: "The kitchen-stove classic",
    moment: "Sunday kitchen",
    recipe: { ratio: "Fill the basket level", grind: "Fine-medium", water: "Hot, to the valve", time: "4–5 min" },
    notes: ["Bold", "Nostalgic", "Concentrated"],
    desc: "The percolating gurgle of a stovetop pot is the sound of a hundred kitchens. It pushes hot water up through the grounds for a brew somewhere between espresso and drip — strong, comforting, and gloriously unfussy.",
    barista: "Start with hot water and pull it off the heat the moment it gurgles. Walk away and you'll scorch the pour bitter.",
  },
];

const principles = [
  {
    title: "Weigh, don't guess",
    desc: "A kitchen scale turns a good cup into a repeatable one. Ratios are the difference between luck and craft.",
  },
  {
    title: "Grind fresh, grind right",
    desc: "Whole beans hold their aroma; pre-ground loses it within minutes. Match the grind to the method, every time.",
  },
  {
    title: "Mind the water",
    desc: "Just off the boil, never roaring. Too hot scorches and turns it bitter; too cool and it tastes flat and sour.",
  },
];

const shopQualities = [
  {
    title: "Seats you can sink into",
    desc: "The best shops are designed for staying, not turning tables. Worn leather, window nooks, a bench by the bookshelf.",
  },
  {
    title: "Sound that hums, never shouts",
    desc: "A low murmur of conversation, the hiss of the steam wand, a record playing somewhere — quiet enough to think, alive enough to feel.",
  },
  {
    title: "Light worth reading by",
    desc: "Big windows by day, warm lamps by evening. Light shapes the mood of a room more than any menu ever could.",
  },
  {
    title: "Baristas who remember you",
    desc: "Great coffee shops are personal. Your order, your name, your usual corner — small recognitions that turn a shop into a place.",
  },
  {
    title: "Room to work, grace to linger",
    desc: "Outlets that exist, Wi-Fi that works, and no side-eye when one cup stretches into a whole afternoon of writing.",
  },
  {
    title: "Something to discover",
    desc: "A shelf of borrowed books, local art on the walls, a single-origin you've never tried. A reason to look up from your cup.",
  },
];

const specs = [
  { key: "ratio", label: "Ratio" },
  { key: "grind", label: "Grind" },
  { key: "water", label: "Water" },
  { key: "time", label: "Time" },
] as const;

export default function BrewsPage() {
  return (
    <div>
      <div className="page-wrap">
        <PageHeader
          title="Six brews we keep coming back to"
          description="The recipes we've dialed in over a thousand mornings, and what separates a coffee shop you visit from one you belong to."
        />

        <figure className="mx-auto mb-24 max-w-3xl py-4 text-center sm:mb-32">
          <blockquote className="font-heading text-[26px] italic leading-snug text-foreground sm:text-[32px]">
            &ldquo;Coffee is a language in itself. The brew is the grammar — the care you pour into it is the
            poetry.&rdquo;
          </blockquote>
          <figcaption className="meta mt-5">From behind our counter</figcaption>
        </figure>
      </div>

      {/* The brews: one row each, a spec sheet beside the story */}
      <section aria-labelledby="brews-heading" className="page-wrap">
        <div className="section-head">
          <h2 id="brews-heading">The brews</h2>
          <p className="meta">Ratio, grind, water and time for each</p>
        </div>

        <div className="divide-y divide-border">
          {brews.map(({ name, tagline, moment, recipe, notes, desc, barista }) => (
            <article
              key={name}
              id={name.toLowerCase().replace(/[^a-z]+/g, "-")}
              className="grid scroll-mt-24 gap-8 py-12 first:pt-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,18rem)] lg:gap-12"
            >
              <header>
                <h3 className="mb-2 text-[30px] leading-tight sm:text-[34px]">{name}</h3>
                <p className="text-secondary-text">{tagline}</p>
                <p className="meta mt-3">Best for: {moment.toLowerCase()}</p>
              </header>

              <div className="max-w-[60ch]">
                <p className="mb-6 text-[17px] leading-relaxed text-foreground/90">{desc}</p>
                <div className="rounded-xl bg-card px-5 py-4">
                  <p className="mb-1 font-sans text-[13px] font-medium text-primary">Barista&apos;s note</p>
                  <p className="text-[16px] leading-relaxed text-secondary-text">{barista}</p>
                </div>
              </div>

              <div>
                <dl className="overflow-hidden rounded-xl border border-border">
                  {specs.map(({ key, label }) => (
                    <div
                      key={key}
                      className="grid grid-cols-[5rem_1fr] gap-3 border-b border-border px-4 py-3 font-sans text-sm last:border-0"
                    >
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="tabular text-foreground">{recipe[key]}</dd>
                    </div>
                  ))}
                </dl>
                <p className="meta mt-4">Tastes {notes.map((n) => n.toLowerCase()).join(", ")}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Principles */}
      <section aria-labelledby="rules-heading" className="page-wrap mt-24 sm:mt-32">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
          <div>
            <h2 id="rules-heading" className="mb-4 text-[28px] leading-tight sm:text-[32px]">
              Three rules we brew by
            </h2>
            <p className="text-secondary-text">
              Whatever the method, the fundamentals never change. Get these right and almost any brew turns
              out worth sitting down for.
            </p>
          </div>
          <dl className="divide-y divide-border border-y border-border">
            {principles.map(({ title, desc }) => (
              <div key={title} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
                <dt className="font-heading text-lg">{title}</dt>
                <dd className="text-secondary-text">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Coffee shop vision */}
      <section aria-labelledby="shop-heading" className="page-wrap mt-24 sm:mt-32">
        <div className="mb-10 max-w-2xl">
          <h2 id="shop-heading" className="mb-4 text-[28px] leading-tight sm:text-[32px]">
            What makes a great coffee shop
          </h2>
          <p className="text-secondary-text">
            It was never just about the coffee. The best shops are third places — not home, not work, but
            somewhere your thoughts get room to breathe. Here&apos;s what we look for.
          </p>
        </div>

        <ul className="grid gap-x-12 gap-y-8 border-t border-border pt-8 md:grid-cols-2 lg:grid-cols-3">
          {shopQualities.map(({ title, desc }) => (
            <li key={title}>
              <h3 className="mb-2 text-xl leading-snug">{title}</h3>
              <p className="text-base leading-relaxed text-secondary-text">{desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Close */}
      <section className="page-wrap mt-24 sm:mt-32">
        <div className="surface flex flex-col items-start justify-between gap-6 p-8 sm:p-12 md:flex-row md:items-center">
          <div>
            <h2 className="mb-2 text-[28px] leading-tight">Found your brew? Now find a story.</h2>
            <p className="text-secondary-text">Pour the cup you just learned to make and settle into the archive.</p>
          </div>
          <Link href="/archive" className="btn btn-primary shrink-0">
            Browse the archive
          </Link>
        </div>
      </section>
    </div>
  );
}
