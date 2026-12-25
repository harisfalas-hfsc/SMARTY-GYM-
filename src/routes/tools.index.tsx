import { createFileRoute, Link } from "@tanstack/react-router";
import { Timer, Repeat, Dumbbell, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { MobilePhotoCard } from "@/components/home/MobilePhotoCard";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import timerCard from "@/assets/tools/timer-card.jpg";
import roundsCard from "@/assets/tools/rounds-card.jpg";
import oneRmCard from "@/assets/tools/1rm-card.jpg";
import { PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/tools/")({
  head: () => ({
    meta: [
      { title: "Free Workout Tools — Timer & 1RM | SmartyGym" },
      {
        name: "description",
        content:
          "Free SmartyGym training tools: interval workout timer, big-button rounds tracker and Brzycki 1RM calculator.",
      },
      { property: "og:title", content: "SmartyGym Tools — Free training tools" },
      {
        property: "og:description",
        content: "Workout timer, rounds tracker and 1RM calculator — free tools by SmartyGym.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://smartygym.com/tools" },
    ],
    links: [{ rel: "canonical", href: "https://smartygym.com/tools" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              url: "https://smartygym.com/tools",
              name: "SmartyGym Tools",
              description:
                "Free SmartyGym training tools: interval workout timer, big-button rounds tracker and Brzycki 1RM calculator.",
              inLanguage: "en",
              isPartOf: { "@id": "https://smartygym.com/#website" },
              mainEntity: {
                "@type": "ItemList",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Workout Timer",
                    url: "https://smartygym.com/tools/workout-timer",
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "Rounds Tracker",
                    url: "https://smartygym.com/tools/rounds-tracker",
                  },
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: "1RM Calculator",
                    url: "https://smartygym.com/tools/1rm-calculator",
                  },
                ],
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://smartygym.com/" },
                { "@type": "ListItem", position: 2, name: "Tools", item: "https://smartygym.com/tools" },
              ],
            },
          ],
        }),
      },
    ],
  }),

  component: ToolsPage,
});

type Tool = {
  id: string;
  title: string;
  description: string;
  to: string;
  image: string;
  icon: LucideIcon;
};

const TOOLS: Tool[] = [
  {
    id: "workout-timer",
    title: "Workout Timer",
    description: "Customizable interval timer for HIIT, Tabata and circuit training sessions.",
    to: "/tools/workout-timer",
    image: timerCard,
    icon: Timer,
  },
  {
    id: "rounds-tracker",
    title: "Rounds Tracker",
    description: "Big-button counter — tap to track rounds and optional reps during your workout.",
    to: "/tools/rounds-tracker",
    image: roundsCard,
    icon: Repeat,
  },
  {
    id: "1rm-calculator",
    title: "1RM Calculator",
    description: "Estimate your one-rep maximum and get your training percentages instantly.",
    to: "/tools/1rm-calculator",
    image: oneRmCard,
    icon: Dumbbell,
  },
];

function ToolCard({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  return (
    <Link
      to={tool.to as never}
      className="app-card group relative block h-56 overflow-hidden transition-all duration-300 sm:h-64"
    >
      <img
        src={tool.image}
        alt={tool.title}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 max-md:brightness-[0.72] max-md:saturate-[1.05]"
      />
      <div className="absolute inset-0 hidden bg-gradient-to-t from-background via-background/70 to-background/10 md:block" />
      <div className="absolute inset-0 md:hidden" style={{ background: "var(--gradient-photo-card)" }} />
      <div className="relative flex h-full flex-col justify-end p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold leading-tight sm:text-xl max-md:text-hero-foreground max-md:photo-copy-shadow">{tool.title}</h2>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-primary/40 bg-card text-primary shadow-sm transition-transform duration-300 group-hover:scale-110 max-md:border-hero-foreground/50 max-md:bg-hero-foreground/10 max-md:text-hero-foreground max-md:shadow-none">
            <Icon className="h-5 w-5" />
          </span>
        </div>
        <p className="text-sm leading-snug text-muted-foreground max-md:text-hero-foreground/85 max-md:photo-copy-shadow">{tool.description}</p>
      </div>
    </Link>
  );
}

function ToolsPage() {
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!api) return;
    const sync = () => setActive(api.selectedScrollSnap());
    sync();
    api.on("select", sync);
    api.on("reInit", sync);
    return () => { api.off("select", sync); api.off("reInit", sync); };
  }, [api]);
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <PageHeader eyebrow="SmartyGym tools"
        title={
          <>
            Free <span className="text-primary">training tools</span>
          </>
        }
        subtitle="Simple training tools you can use straight from your phone, mid-session."
      />

      <div className="md:hidden">
        <div className="mb-3 mt-5 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Explore</h2>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="icon" aria-label="Previous tool" onClick={() => api?.scrollPrev()} className="h-8 w-8 rounded-full"><ChevronLeft className="h-4 w-4" /></Button>
            <Button type="button" variant="outline" size="icon" aria-label="Next tool" onClick={() => api?.scrollNext()} className="h-8 w-8 rounded-full"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <Carousel setApi={setApi} opts={{ align: "start", loop: true }} aria-label="Training tools">
          <CarouselContent className="-ml-2">
            {TOOLS.map((tool, index) => <CarouselItem key={tool.id} className="basis-[88%] pl-2">
              <Link to={tool.to as never} className="block">
                <MobilePhotoCard image={tool.image} title={tool.title} eyebrow="Smarty Tools" description={tool.description} priority={index === 0} />
              </Link>
            </CarouselItem>)}
          </CarouselContent>
        </Carousel>
        <div className="mobile-carousel-dots my-3 flex justify-center gap-1">
          {TOOLS.map((tool, index) => <Button key={tool.id} size="icon" variant="ghost" aria-label={`Go to ${tool.title}`} aria-current={index === active ? "true" : undefined} onClick={() => api?.scrollTo(index)} className="h-8 w-8 rounded-full p-0">
            <span className={index === active ? "h-2 w-2 rounded-full bg-brand-blue" : "h-2 w-2 rounded-full bg-muted-foreground/30"} />
          </Button>)}
        </div>
      </div>

      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>

      <div className="mt-8 text-center text-xs text-muted-foreground">
        Want a session built around your goal?{" "}
        <Link to="/create-your-own-workout" className="font-semibold text-primary">
          Ask Smarty Coach →
        </Link>
      </div>
    </div>
  );
}
