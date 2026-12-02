import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SmartyCard } from "@/components/SmartyCard";
import { TRAINING_TOPICS } from "@/lib/seo/training-topics";
import { TOPIC_VISUALS, DEFAULT_TOPIC_VISUAL, SHARE_IMAGE } from "@/lib/seo/training-topic-icons";

const SITE = "https://smartygym.com";
const URL = `${SITE}/training`;

const TITLE = "Online Fitness and Personalized Training — SmartyGym Training Hub";
const DESCRIPTION =
  "Explore how SmartyGym trains you online: personalized workouts, strength, cardio, metabolic conditioning, mobility, bodyweight and home training, plus daily workout programs.";

export const Route = createFileRoute("/training/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:image", content: SHARE_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: SHARE_IMAGE },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              "@id": `${URL}#webpage`,
              url: URL,
              name: TITLE,
              description: DESCRIPTION,
              inLanguage: "en",
              isPartOf: { "@id": `${SITE}/#website` },
              publisher: { "@id": `${SITE}/#organization` },
              hasPart: TRAINING_TOPICS.map((t) => ({
                "@type": "WebPage",
                url: `${SITE}/training/${t.slug}`,
                name: t.h1,
                description: t.metaDescription,
              })),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                { "@type": "ListItem", position: 2, name: "Training", item: URL },
              ],
            },
          ],
        }),
      },
    ],
  }),
  component: TrainingHub,
});

function TrainingHub() {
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
          <li className="text-foreground">Training</li>
        </ol>
      </nav>

      <PageHeader
        eyebrow="Training"
        title={
          <>
            Online fitness,
            <br />
            <span className="text-primary">personalized training</span>
          </>
        }
        subtitle="SmartyGym builds a complete workout from your training profile — your goals, experience, equipment, time and limitations. These pages explain each type of training and where to start."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {TRAINING_TOPICS.map((topic) => (
          <SmartyCard
            key={topic.slug}
            tone={(TOPIC_VISUALS[topic.slug] ?? DEFAULT_TOPIC_VISUAL).tone}
            eyebrowIcon={(TOPIC_VISUALS[topic.slug] ?? DEFAULT_TOPIC_VISUAL).Icon}
            eyebrow={topic.eyebrow}
            title={topic.h1}
            description={topic.metaDescription}
          >
            <Link
              to="/training/$slug"
              params={{ slug: topic.slug }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
            >
              Read about {topic.h1.toLowerCase()}
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </SmartyCard>
        ))}
      </div>
    </div>
  );
}
