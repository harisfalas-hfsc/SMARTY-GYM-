import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Zap, Dumbbell, Flame, Leaf } from "lucide-react";
import { TOPIC_VISUALS, DEFAULT_TOPIC_VISUAL, SHARE_IMAGE } from "@/lib/seo/training-topic-icons";
import { PageHeader } from "@/components/PageHeader";
import { SmartyCard } from "@/components/SmartyCard";
import { TOPIC_BY_SLUG, sanitizeTopicForFreeAccess } from "@/lib/seo/training-topics";

const SITE = "https://smartygym.com";

export const Route = createFileRoute("/training/$slug")({
  loader: async ({ params }) => {
    const topic = TOPIC_BY_SLUG[params.slug];
    if (!topic) throw notFound();
    try {
      const { getFreeAccessMode } = await import("@/lib/free-access.functions");
      const { freeAccessMode } = await getFreeAccessMode();
      return freeAccessMode ? sanitizeTopicForFreeAccess(topic) : topic;
    } catch {
      return topic;
    }
  },
  head: ({ params, loaderData }) => {
    const topic = loaderData ?? TOPIC_BY_SLUG[params.slug];
    if (!topic) return {};
    const url = `${SITE}/training/${topic.slug}`;
    return {
      meta: [
        { title: topic.title },
        { name: "description", content: topic.metaDescription },
        { property: "og:title", content: topic.title },
        { property: "og:description", content: topic.metaDescription },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:image", content: SHARE_IMAGE },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: SHARE_IMAGE },
        { name: "twitter:title", content: topic.title },
        { name: "twitter:description", content: topic.metaDescription },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": `${url}#webpage`,
                url,
                name: topic.title,
                description: topic.metaDescription,
                inLanguage: "en",
                isPartOf: { "@id": `${SITE}/#website` },
                about: { "@id": `${SITE}/#software` },
                publisher: { "@id": `${SITE}/#organization` },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                  { "@type": "ListItem", position: 2, name: "Training", item: `${SITE}/training` },
                  { "@type": "ListItem", position: 3, name: topic.h1, item: url },
                ],
              },
            ],
          }),
        },
      ],
    };
  },
  component: TopicPage,
});

function TopicPage() {
  const topic = Route.useLoaderData();
  const visual = TOPIC_VISUALS[topic.slug] ?? DEFAULT_TOPIC_VISUAL;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/" className="hover:text-primary">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/training" className="hover:text-primary">
              Training
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground">{topic.h1}</li>
        </ol>
      </nav>

      <PageHeader eyebrow={topic.eyebrow} title={topic.h1} subtitle={topic.intro} />

      <div className="flex flex-col gap-6">
        {topic.sections.map((section) => (
          <SmartyCard
            key={section.heading}
            tone={visual.tone}
            eyebrow={topic.eyebrow}
            eyebrowIcon={visual.Icon}
            title={section.heading} description={section.body}>
            {section.bullets && (
              <ul className="flex flex-col gap-2 text-sm leading-6 text-muted-foreground sm:text-base">
                {section.bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span aria-hidden="true" className="text-primary">
                      •
                    </span>
                    <span className="min-w-0">{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </SmartyCard>
        ))}

        <SmartyCard tone={visual.tone} eyebrow="Session structure" eyebrowIcon={visual.Icon} title={topic.slug === "workout-structure" ? "Session flow — with a finisher when appropriate" : "How every SmartyGym session flows"}>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SESSION_FLOW.map((step, i) => (
              <li key={step.name} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <step.Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0">
                    {i + 1}. {step.name}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </SmartyCard>

        <SmartyCard title="Common questions">
          <div className="flex flex-col divide-y divide-border">
            {topic.faq.map((item, i) => (
              <details key={item.q} className="group py-3" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-foreground sm:text-base [&::-webkit-details-marker]:hidden">
                  <h3 className="min-w-0">{item.q}</h3>
                  <ChevronDown className="h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">{item.a}</p>
              </details>
            ))}
          </div>
        </SmartyCard>

        <SmartyCard title="Start training">
          <ul className="flex flex-col gap-2.5">
            {topic.appLinks.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to as never}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary sm:text-base"
                >
                  {l.label}
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </SmartyCard>

        <SmartyCard title="Related training topics">
          <ul className="flex flex-col gap-2.5">
            {topic.related.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to as never}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary sm:text-base"
                >
                  {l.label}
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </SmartyCard>
      </div>
    </div>
  );
}

const SESSION_FLOW = [
  { name: "Activation", Icon: Zap, text: "Short movements that wake up the muscles and joints you are about to train." },
  { name: "Main Workout", Icon: Dumbbell, text: "The core of the session, matched to your goal, level, equipment and time." },
  { name: "Finisher", Icon: Flame, text: "A focused closing block that completes the work of the day." },
  { name: "Cool Down", Icon: Leaf, text: "Easy movement and stretching to bring your body back to rest." },
];
