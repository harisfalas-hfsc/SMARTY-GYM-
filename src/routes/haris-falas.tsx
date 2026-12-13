import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  Award,
  Building2,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Move3d,
  PenLine,
  Rocket,
  ShieldCheck,
  Stethoscope,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import harisPhoto from "@/assets/haris-falas-coach.jpg";
import { PageHeader } from "@/components/PageHeader";
import { iconTone } from "@/lib/icon-tone";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { authoredArticlesSchema, type AuthoredArticle } from "@/lib/seo/blog-author";

/** Published articles for the profile; an outage shows the profile without the list. */
async function loadAuthoredArticles(): Promise<AuthoredArticle[]> {
  try {
    const { data, error } = await supabase
      .from("blog_articles")
      .select("slug,title,published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(1000);
    if (error) return [];
    return ((data ?? []) as AuthoredArticle[]).filter((a) => /^[a-z0-9-]+$/.test(a.slug));
  } catch {
    return [];
  }
}

const URL = "https://smartygym.com/haris-falas";
const TITLE =
  "Haris Falas — Sports Scientist & Strength Coach | SmartyGym";
const DESCRIPTION =
  "Haris Falas: BSc Sport Science, EXOS Performance Specialist, 20+ years in strength & conditioning and elite football. The training philosophy behind Smarty Coach.";

export const Route = createFileRoute("/haris-falas")({
  loader: async () => ({ articles: await loadAuthoredArticles() }),
  head: ({ loaderData }) => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "author", content: "Haris Falas" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Person",
              "@id": `${URL}#person`,
              name: "Haris Falas",
              alternateName: ["Coach Haris", "Coach Haris Falas", "Haris Falas CSCS", "Haris Falas Sports Scientist"],
              url: URL,
              jobTitle: "Sports Scientist & Strength and Conditioning Coach",
              description: DESCRIPTION,
              knowsAbout: [
                "Strength and conditioning",
                "Hypertrophy training",
                "Metabolic conditioning",
                "Mobility and stability training",
                "Bodyweight training",
                "Periodization",
                "Progressive overload",
                "Exercise selection and technique",
                "Warm-up and activation",
                "Injury-aware and rehabilitation-informed training",
                "Movement screening",
                "Football performance",
                "Athletic development",
                "Sports science",
                "Workout programming",
              ],
              hasCredential: [
                {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "certification",
                  name: "NSCA Certified Strength and Conditioning Specialist (CSCS)",
                  recognizedBy: {
                    "@type": "Organization",
                    name: "National Strength and Conditioning Association",
                  },
                },
                {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "certification",
                  name: "EXOS Performance and Rehab Specialist",
                  recognizedBy: { "@type": "Organization", name: "EXOS" },
                },
                {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "certification",
                  name: "FMS Specialist",
                  recognizedBy: {
                    "@type": "Organization",
                    name: "Functional Movement Systems",
                  },
                },
                {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "certification",
                  name: "ACE Medical Exercise Specialist",
                  recognizedBy: {
                    "@type": "Organization",
                    name: "American Council on Exercise",
                  },
                },
                {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "degree",
                  name: "BSc Sport Science",
                },
                {
                  "@type": "EducationalOccupationalCredential",
                  credentialCategory: "degree",
                  name: "MBA in Marketing",
                },
              ],
              sameAs: [
                URL,
                "https://www.instagram.com/thesmartygym",
                "https://smartygym.com",
                "https://hfsc.eu/",
              ],
              worksFor: { "@id": "https://smartygym.com/#organization" },
            },

            {
              "@type": "ProfilePage",
              url: URL,
              name: TITLE,
              description: DESCRIPTION,
              mainEntity: { "@id": `${URL}#person` },
              isPartOf: { "@id": "https://smartygym.com/#website" },
              ...(loaderData?.articles.length
                ? { hasPart: authoredArticlesSchema(loaderData.articles) }
                : {}),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://smartygym.com/" },
                { "@type": "ListItem", position: 2, name: "Haris Falas", item: URL },
              ],
            },
          ],
        }),
      },
    ],
  }),

  component: CoachProfilePage,
});

type BulletItem = {
  key: string;
  icon: LucideIcon;
  label: React.ReactNode;
};

const QUALIFICATIONS: BulletItem[] = [
  { key: "sports-science-football", icon: Activity, label: "Sports Scientist specialised in Football Performance" },
  { key: "strength-conditioning", icon: Dumbbell, label: "Strength and Conditioning Coach" },
  { key: "mba-marketing", icon: GraduationCap, label: "MBA in Marketing" },
  { key: "exos-specialist", icon: HeartPulse, label: "EXOS Performance and Rehab Specialist" },
  { key: "fms-specialist", icon: Move3d, label: "FMS Specialist" },
  { key: "ace-medical-exercise", icon: Stethoscope, label: "ACE Medical Exercise Specialist" },
  { key: "nsca-cscs", icon: Award, label: "NSCA CSCS" },
];

const EXPERIENCE: BulletItem[] = [
  { key: "elite-football-coach", icon: Trophy, label: "Strength and Conditioning Coach in elite football" },
  { key: "top-level-teams", icon: Users, label: "Worked with top-level football teams" },
  { key: "performance-programs", icon: ShieldCheck, label: "Designed performance programs and injury-prevention systems" },
  {
    key: "hfsc-founder",
    icon: Building2,
    label: (
      <>
        Founder and Head Coach of{" "}
        <a
          href="https://hfsc.eu/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary"
        >
          HFSC
        </a>
      </>
    ),
  },
  { key: "smartygym-founder", icon: Rocket, label: "Founder of SMARTYGYM" },
];

function Bullets({ items }: { items: BulletItem[] }) {
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-3 text-sm sm:text-base">
          <span
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
              iconTone(item.key),
            )}
            aria-hidden="true"
          >
            <item.icon className="h-4 w-4" />
          </span>
          <span className="min-w-0">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

function CoachProfilePage() {
  const { articles } = Route.useLoaderData();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-6 h-32 w-32 overflow-hidden rounded-full border-4 border-primary sm:h-40 sm:w-40">
          <img
            src={harisPhoto}
            alt="Haris Falas — Sports Scientist and Strength & Conditioning Coach"
            className="h-full w-full object-cover object-center"
            width={320}
            height={320}
            loading="eager"
            decoding="async"
          />
        </div>
        <PageHeader
          className="mb-0 mt-4"
          title={
            <>
              Haris <span className="text-primary">Falas</span>
            </>
          }
          subtitle="Sports Scientist and Strength & Conditioning Coach"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-coach-line">
          <CardHeader>
            <CardTitle className="text-xl text-primary sm:text-2xl">
              <h2 className="text-xl font-semibold text-primary sm:text-2xl">Qualifications</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Bullets items={QUALIFICATIONS} />
          </CardContent>
        </Card>

        <Card className="border border-coach-line">
          <CardHeader>
            <CardTitle className="text-xl text-primary sm:text-2xl">
              <h2 className="text-xl font-semibold text-primary sm:text-2xl">Professional Experience</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Bullets items={EXPERIENCE} />
          </CardContent>
        </Card>
      </div>

      {articles.length > 0 && (
        <Card className="mt-6 border border-coach-line">
          <CardHeader>
            <CardTitle className="text-xl text-primary sm:text-2xl">
              <h2 className="text-xl font-semibold text-primary sm:text-2xl">
                Articles by Haris Falas
              </h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid max-h-96 gap-x-8 gap-y-3 overflow-y-auto pr-2 text-sm sm:grid-cols-2 sm:text-base lg:grid-cols-3">
              {articles.map((a) => (
                <li key={a.slug} className="min-w-0">
                  <Link
                    to="/blog/$slug"
                    params={{ slug: a.slug }}
                    className="font-medium text-foreground hover:text-primary"
                  >
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="mt-10 flex flex-col items-center gap-3">
        <Button asChild size="lg" className="font-extrabold uppercase">
          <Link to="/founder-note">
            <PenLine className="mr-2 h-4 w-4" />
            A note from the founder
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          Train with confidence under expert guidance
        </p>
      </div>
    </main>
  );
}
