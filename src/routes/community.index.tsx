import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useState, type ReactNode } from "react";
import {
  Loader2,
  Trophy,
  Users,
  Star,
  MessageSquare,
  Dumbbell,
  Flame,
  ArrowRight,
  Clock,
  ThumbsUp,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CreatorLink } from "@/components/community/CreatorLink";
import { MemberAvatar } from "@/components/community/MemberCard";
import { CommunityGateDialog, useCommunityAccess } from "@/components/community/useCommunityAccess";
import {
  fetchCommunityCreators,
  fetchCommunityWorkouts,
  fetchLatestComments,
  fetchLeaders,
  fetchCategories,
} from "@/lib/community-queries";
import { CATEGORIES, normalizeStars } from "@/lib/workout/spec";
import { supabase } from "@/integrations/supabase/client";
import type {
  CommunityComment,
  CommunityMember,
  CommunityWorkoutCard as CardData,
} from "@/lib/community";
import pageHeroImage from "@/assets/community-card.jpg";

export const Route = createFileRoute("/community/")({
  validateSearch: z.object({
    tab: z.string().default("feed").catch("feed"),
    category: z.string().default("").catch(""),
    workoutSort: z.string().default("latest").catch("latest"),
    memberSort: z.string().default("score").catch("score"),
    rankSort: z.string().default("completed").catch("completed"),
    talkSort: z.string().default("newest").catch("newest"),
  }),
  head: () => ({
    meta: [
      { title: "Smarty Community | Train together | SmartyGym" },
      {
        name: "description",
        content:
          "Shared workouts from every Smarty member, member rankings, workout rankings and the comments on every shared session.",
      },
      { property: "og:title", content: "Smarty Community | Train together" },
      {
        property: "og:description",
        content: "Shared workouts, member rankings, workout rankings and shared-workout comments.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://smartygym.com/community" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Smarty Community | Train together" },
      {
        name: "twitter:description",
        content: "Shared workouts, member rankings, workout rankings and shared-workout comments.",
      },
    ],
    links: [{ rel: "canonical", href: "https://smartygym.com/community" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              "@id": "https://smartygym.com/community#webpage",
              url: "https://smartygym.com/community",
              name: "Smarty Community | Train together",
              inLanguage: "en",
              isPartOf: { "@id": "https://smartygym.com/#website" },
              publisher: { "@id": "https://smartygym.com/#organization" },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://smartygym.com/" },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Smarty Community",
                  item: "https://smartygym.com/community",
                },
              ],
            },
          ],
        }),
      },
    ],
  }),
  component: CommunityPage,
});

type WorkoutSortKey = "latest" | "oldest";
type MemberSortKey = "score" | "current_streak" | "workouts_completed" | "workouts_shared";
type RankSortKey = "completed" | "liked" | "rated" | "commented";
type TalkSortKey = "newest" | "oldest" | "discussed";

const PREVIEW_LIMIT = 10;

const MEMBER_FILTERS: { value: MemberSortKey; label: string; unit: string }[] = [
  { value: "score", label: "Score", unit: "pts" },
  { value: "current_streak", label: "Streak", unit: "days" },
  { value: "workouts_completed", label: "Completed", unit: "done" },
  { value: "workouts_shared", label: "Shared", unit: "shared" },
];

const WORKOUT_FILTERS: { value: WorkoutSortKey; label: string }[] = [
  { value: "latest", label: "Latest" },
  { value: "oldest", label: "Oldest" },
];

const RANK_FILTERS: { value: RankSortKey; label: string; unit: string }[] = [
  { value: "completed", label: "Most completed", unit: "done" },
  { value: "liked", label: "Most liked", unit: "likes" },
  { value: "rated", label: "Top rated", unit: "avg" },
  { value: "commented", label: "Most commented", unit: "comments" },
];

const TALK_FILTERS: { value: TalkSortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "discussed", label: "Most discussed" },
];

type FeedComment = CommunityComment & { workout_name?: string | null };
const COMMUNITY_TABS = [
  { value: "feed", label: "Feed" },
  { value: "discover", label: "Discover" },
  { value: "leaderboard", label: "Leaderboard" },
  { value: "mine", label: "My Community" },
] as const;
const browseSearch = { sort: "latest", difficulty: 0, category: "", q: "" };

function CommunityPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const access = useCommunityAccess();
  const tab = COMMUNITY_TABS.some((t) => t.value === search.tab) ? search.tab : "feed";
  const workoutSort = search.workoutSort === "oldest" ? "oldest" : "latest";
  const memberSort = MEMBER_FILTERS.find((f) => f.value === search.memberSort)?.value ?? "score";
  const rankSort = RANK_FILTERS.find((f) => f.value === search.rankSort)?.value ?? "completed";
  const talkSort = TALK_FILTERS.find((f) => f.value === search.talkSort)?.value ?? "newest";
  function change(
    key: "tab" | "category" | "workoutSort" | "memberSort" | "rankSort" | "talkSort",
    value: string,
  ) {
    void navigate({ search: (prev) => ({ ...prev, [key]: value }), resetScroll: false });
  }

  const workouts = useQuery({
    queryKey: ["community", "discover", workoutSort, search.category],
    queryFn: () =>
      fetchCommunityWorkouts({
        sort: workoutSort,
        category: search.category || null,
        limit: PREVIEW_LIMIT,
      }),
    enabled: tab === "discover",
    staleTime: 60_000,
  });
  const categories = useQuery({
    queryKey: ["community", "categories"],
    queryFn: fetchCategories,
    enabled: tab === "discover",
    staleTime: 60_000,
  });
  const members = useQuery({
    queryKey: ["community", "members", memberSort],
    queryFn: () =>
      memberSort === "workouts_shared"
        ? fetchCommunityCreators("workouts_shared", PREVIEW_LIMIT)
        : fetchLeaders(memberSort, PREVIEW_LIMIT),
    enabled: tab === "leaderboard",
    staleTime: 60_000,
  });
  const ranked = useQuery({
    queryKey: ["community", "ranked", rankSort],
    queryFn: () => fetchCommunityWorkouts({ sort: rankSort, limit: PREVIEW_LIMIT }),
    enabled: tab === "leaderboard",
    staleTime: 60_000,
  });
  const comments = useQuery({
    queryKey: ["community", "comments", talkSort],
    queryFn: async () => {
      const rows = await fetchLatestComments(30, talkSort === "oldest" ? "oldest" : "newest");
      if (talkSort !== "discussed") return rows.slice(0, PREVIEW_LIMIT);
      const counts = new Map<string, number>();
      for (const c of rows) counts.set(c.workout_id, (counts.get(c.workout_id) ?? 0) + 1);
      return [...rows]
        .sort(
          (a, b) =>
            (counts.get(b.workout_id) ?? 0) - (counts.get(a.workout_id) ?? 0) ||
            +new Date(b.created_at) - +new Date(a.created_at),
        )
        .slice(0, PREVIEW_LIMIT);
    },
    enabled: tab === "feed",
    staleTime: 60_000,
  });

  function open(id: string) {
    access.guard(() => {
      void navigate({ to: "/community/workout/$workoutId", params: { workoutId: id } });
    });
  }
  const categoryOptions = (categories.data ?? []).filter((c) =>
    CATEGORIES.includes(c as (typeof CATEGORIES)[number]),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
      <PageHeader
        eyebrow="SmartyGym"
        icon={Users}
        title="Smarty Community"
        subtitle="Train together, share workouts and celebrate your progress."
        mobileDescriptionCard={false}
        className="mb-6"
      />
      <Tabs value={tab} onValueChange={(value) => change("tab", value)}>
        <TabsList
          aria-label="Community sections"
          className="mb-6 grid h-auto w-full grid-cols-[0.7fr_0.9fr_1.15fr_1.25fr] justify-start gap-0 rounded-none border-b border-border bg-transparent p-0 md:flex md:gap-8"
        >
          {COMMUNITY_TABS.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="min-w-0 rounded-none border-b-2 border-transparent px-1 py-4 text-[11px] font-semibold text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none sm:px-3 sm:text-sm md:px-0 md:text-base"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="feed" className="space-y-8">
          <Welcome onDiscover={() => change("tab", "discover")} />
          <TalkPanel
            comments={comments.data ?? null}
            error={comments.isError}
            sort={talkSort}
            onSort={(v) => change("talkSort", v)}
            onOpen={open}
            onDiscover={() => change("tab", "discover")}
          />
        </TabsContent>
        <TabsContent value="discover" className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeading
              title="Find your next workout"
              description="Discover sessions created and shared by SmartyGym members."
            />
            <SortControl
              label="Sort shared workouts"
              value={workoutSort}
              options={WORKOUT_FILTERS}
              onChange={(v) => change("workoutSort", v)}
            />
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Workout categories">
            <Button
              variant={!search.category ? "default" : "outline"}
              className="rounded-full"
              aria-pressed={!search.category}
              onClick={() => change("category", "")}
            >
              All
            </Button>
            {categoryOptions.map((c) => (
              <Button
                key={c}
                variant={search.category === c ? "default" : "outline"}
                className="rounded-full text-xs"
                aria-pressed={search.category === c}
                onClick={() => change("category", c)}
              >
                {c}
              </Button>
            ))}
          </div>
          {workouts.isError ? (
            <LoadError />
          ) : !workouts.data ? (
            <Spinner />
          ) : workouts.data.length ? (
            <WorkoutGrid rows={workouts.data} onOpen={open} />
          ) : (
            <Invitation
              icon={Dumbbell}
              title="No shared workouts yet"
              description={
                search.category
                  ? "There are no shared workouts in this category yet. Explore another category or create a session of your own."
                  : "Be the first to inspire the community with a workout of your own."
              }
            >
              <CreateLink />
            </Invitation>
          )}
          <div className="flex justify-center">
            <Button asChild variant="outline" className="h-11">
              <Link
                to="/community/workouts"
                search={{ ...browseSearch, sort: workoutSort, category: search.category }}
              >
                See all shared workouts <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <Invitation
            icon={Dumbbell}
            title="Your workout could inspire someone"
            description="Create a session of your own, then use its Share with community option to let other members train it."
          >
            <CreateLink />
          </Invitation>
        </TabsContent>
        <TabsContent value="leaderboard" className="space-y-6">
          <SectionHeading
            title="Celebrate the community"
            description="Discover active members and the shared sessions the community enjoys most."
          />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <MemberRankingPanel
              rows={members.data ?? null}
              error={members.isError}
              sort={memberSort}
              onSort={(v) => change("memberSort", v)}
            />
            <WorkoutRankingPanel
              rows={ranked.data ?? null}
              error={ranked.isError}
              sort={rankSort}
              onSort={(v) => change("rankSort", v)}
              onOpen={open}
            />
          </div>
        </TabsContent>
        <TabsContent value="mine">
          {!access.checked ? (
            <Spinner />
          ) : !access.signedIn ? (
            <Invitation
              icon={Users}
              title="Your place in the community"
              description="Sign in to see the workouts you have shared and your community activity."
            >
              <Button asChild className="h-11">
                <Link to="/auth">Sign in</Link>
              </Button>
            </Invitation>
          ) : (
            <MyCommunity
              userId={access.userId!}
              onOpen={open}
              onLeaderboard={() => change("tab", "leaderboard")}
            />
          )}
        </TabsContent>
      </Tabs>
      <CommunityGateDialog
        open={access.gateOpen}
        onOpenChange={access.setGateOpen}
        signedIn={access.signedIn}
        wasPremium={access.wasPremium}
      />
    </div>
  );
}

function Welcome({ onDiscover }: { onDiscover: () => void }) {
  return (
    <section className="app-card overflow-hidden md:grid md:grid-cols-2">
      <img
        src={pageHeroImage}
        alt="Training together with the SmartyGym community"
        width={1200}
        height={800}
        fetchPriority="high"
        className="aspect-[16/9] w-full object-cover md:aspect-auto md:h-full md:min-h-72"
      />
      <div className="flex flex-col justify-center gap-4 p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Better together</p>
        <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
          Train together, grow together
        </h2>
        <p className="text-sm leading-6 text-muted-foreground sm:text-base">
          Find a workout you love, share a session you created, and encourage other members along
          the way.
        </p>
        <Button className="mt-2 h-12 w-full md:w-fit" onClick={onDiscover}>
          Discover workouts <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

function SortControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-11 w-full bg-card sm:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Invitation({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="app-card flex flex-col items-start gap-3 p-5 sm:p-6">
      <Icon className="h-7 w-7 text-primary" aria-hidden="true" />
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      {children && <div className="mt-1">{children}</div>}
    </section>
  );
}

function CreateLink() {
  return (
    <Button asChild className="h-11">
      <Link to="/create-your-own-workout">
        Create a workout <ArrowRight className="ml-2 h-4 w-4" />
      </Link>
    </Button>
  );
}
function Spinner() {
  return (
    <div className="grid min-h-40 place-items-center" role="status" aria-label="Loading community">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <span className="sr-only">Loading community</span>
    </div>
  );
}
function LoadError() {
  return (
    <p role="alert" className="app-card p-5 text-sm text-muted-foreground">
      We could not load this section. Please refresh and try again.
    </p>
  );
}

function WorkoutGrid({ rows, onOpen }: { rows: CardData[]; onOpen: (id: string) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((w) => (
        <WorkoutCard key={w.id} workout={w} onOpen={onOpen} />
      ))}
    </div>
  );
}

function WorkoutCard({ workout: w, onOpen }: { workout: CardData; onOpen: (id: string) => void }) {
  return (
    <article className="app-card flex h-full flex-col p-5">
      <div className="flex items-center gap-3">
        <MemberAvatar name={w.creator_name} avatar={w.creator_avatar} size={10} />
        <div className="min-w-0 text-sm">
          <p className="text-xs text-muted-foreground">Shared by</p>
          <CreatorLink userId={w.creator_id} name={w.creator_name} className="font-semibold" />
        </div>
      </div>
      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-primary">{w.category}</p>
      <h3 className="mt-2 break-words text-xl font-bold leading-snug">{w.name}</h3>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-4 w-4" />
          {w.duration_min} min
        </span>
        <span
          aria-label={`Difficulty ${normalizeStars(w.difficulty_stars)} stars`}
          className="text-primary"
        >
          {"★".repeat(normalizeStars(w.difficulty_stars) || 1)}
        </span>
      </div>
      {w.equipment?.length ? (
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{w.equipment.join(", ")}</p>
      ) : null}
      <div className="mb-5 mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ThumbsUp className="h-3.5 w-3.5" />
          {w.likes} likes
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {w.comments_count} comments
        </span>
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {w.completions} completions
        </span>
        <span className="inline-flex items-center gap-1">
          <Star className="h-3.5 w-3.5" />
          {w.rating_count ? `${Number(w.rating_avg).toFixed(1)} rating` : "Not rated yet"}
        </span>
      </div>
      <Button
        variant="outline"
        className="mt-auto h-11 w-full"
        onClick={() => onOpen(w.id)}
        aria-label={`Open workout: ${w.name}`}
      >
        Open workout <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </article>
  );
}

function RankingShell({
  title,
  description,
  children,
  control,
}: {
  title: string;
  description: string;
  children: ReactNode;
  control: ReactNode;
}) {
  return (
    <section className="app-card p-5 sm:p-6">
      <SectionHeading title={title} description={description} />
      <div className="mb-5 mt-4">{control}</div>
      {children}
    </section>
  );
}
function MemberRankingPanel({
  rows,
  error,
  sort,
  onSort,
}: {
  rows: CommunityMember[] | null;
  error: boolean;
  sort: MemberSortKey;
  onSort: (s: string) => void;
}) {
  const filter = MEMBER_FILTERS.find((f) => f.value === sort);
  const valueOf = (m: CommunityMember) =>
    sort === "score"
      ? m.score
      : sort === "current_streak"
        ? m.current_streak
        : sort === "workouts_completed"
          ? m.workouts_completed
          : m.workouts_shared;
  return (
    <RankingShell
      title="Member leaderboard"
      description="Celebrate training, consistency and sharing. Choose what you want to rank members by."
      control={
        <SortControl
          label="Sort member leaderboard"
          value={sort}
          options={MEMBER_FILTERS}
          onChange={onSort}
        />
      }
    >
      {error ? (
        <LoadError />
      ) : !rows ? (
        <Spinner />
      ) : !rows.length ? (
        <p className="text-sm leading-6 text-muted-foreground">
          No members on this leaderboard yet. Keep training and sharing to take your place.
        </p>
      ) : (
        <ol className="space-y-3">
          {rows.map((m, i) => (
            <li
              key={m.user_id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border-b border-border pb-4 last:border-0 last:pb-0"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-muted text-sm font-bold text-primary">
                {i + 1}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <MemberAvatar name={m.display_name} avatar={m.avatar_url} size={8} />
                  <CreatorLink
                    userId={m.user_id}
                    name={m.display_name}
                    className="min-w-0 break-words text-sm font-bold"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5" />
                    {m.current_streak} day streak
                  </span>
                  <span>{m.workouts_shared} shared</span>
                  <span className="font-bold text-primary">
                    {valueOf(m).toLocaleString()} {filter?.unit}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
        Complete workouts, stay consistent and share your sessions. Every contribution counts.
      </p>
    </RankingShell>
  );
}
function WorkoutRankingPanel({
  rows,
  error,
  sort,
  onSort,
  onOpen,
}: {
  rows: CardData[] | null;
  error: boolean;
  sort: RankSortKey;
  onSort: (s: string) => void;
  onOpen: (id: string) => void;
}) {
  const filter = RANK_FILTERS.find((f) => f.value === sort);
  const valueOf = (w: CardData) =>
    sort === "completed"
      ? w.completions
      : sort === "liked"
        ? w.likes
        : sort === "commented"
          ? w.comments_count
          : Number(Number(w.rating_avg ?? 0).toFixed(1));
  return (
    <RankingShell
      title="Workout leaderboard"
      description="Find community favourites, ranked by completions, likes, ratings or comments."
      control={
        <SortControl
          label="Sort workout leaderboard"
          value={sort}
          options={RANK_FILTERS}
          onChange={onSort}
        />
      }
    >
      {error ? (
        <LoadError />
      ) : !rows ? (
        <Spinner />
      ) : !rows.length ? (
        <p className="text-sm leading-6 text-muted-foreground">
          No workouts in this ranking yet. Try another ranking or explore shared workouts.
        </p>
      ) : (
        <ol className="space-y-3">
          {rows.map((w, i) => (
            <li key={w.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-muted text-sm font-bold text-primary">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-bold">{w.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    By <CreatorLink userId={w.creator_id} name={w.creator_name} />
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {w.category} · {w.duration_min} min
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-primary">
                      {valueOf(w).toLocaleString()} {filter?.unit}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Open ranked workout: ${w.name}`}
                      onClick={() => onOpen(w.id)}
                    >
                      Open workout
                    </Button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </RankingShell>
  );
}

function TalkPanel({
  comments,
  error,
  sort,
  onSort,
  onOpen,
  onDiscover,
}: {
  comments: FeedComment[] | null;
  error: boolean;
  sort: TalkSortKey;
  onSort: (s: string) => void;
  onOpen: (id: string) => void;
  onDiscover: () => void;
}) {
  const [selectedComment, setSelectedComment] = useState<FeedComment | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeading
          title="Community conversations"
          description="Read members' feedback and join the conversation on a shared workout."
        />
        <SortControl
          label="Sort conversations"
          value={sort}
          options={TALK_FILTERS}
          onChange={onSort}
        />
      </div>
      {error ? (
        <LoadError />
      ) : !comments ? (
        <Spinner />
      ) : !comments.length ? (
        <Invitation
          icon={MessageSquare}
          title="Start the conversation"
          description="Tried a shared workout? Open it and leave a comment to encourage its creator."
        >
          <Button className="h-11" onClick={onDiscover}>
            Discover workouts
          </Button>
        </Invitation>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {comments.map((c) => (
            <article key={c.id} className="app-card p-5">
              <div className="flex items-center gap-3">
                <MemberAvatar name={c.author_name} avatar={c.author_avatar} size={10} />
                <div className="min-w-0 text-sm">
                  <CreatorLink userId={c.user_id} name={c.author_name} className="font-bold" />
                  <p className="mt-1 break-words text-xs text-muted-foreground">
                    On {c.workout_name || "a shared workout"}
                  </p>
                </div>
              </div>
              <p className="my-4 break-words text-sm leading-6">{c.body}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedComment(c)}
                  aria-label={`Read comment by ${c.author_name || "Smarty member"}`}
                >
                  Read comment
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpen(c.workout_id)}
                  aria-label={`Join conversation on ${c.workout_name || "a shared workout"}`}
                >
                  Join conversation <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      {comments?.length ? (
        <Invitation
          icon={MessageSquare}
          title="Your experience could help someone"
          description="Open a shared workout to leave feedback, ask a question or cheer on its creator."
        >
          <Button className="h-11" onClick={onDiscover}>
            Explore shared workouts
          </Button>
        </Invitation>
      ) : null}
      <Dialog
        open={selectedComment !== null}
        onOpenChange={(open) => !open && setSelectedComment(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Workout comment</DialogTitle>
            <DialogDescription>
              {selectedComment?.workout_name || "Feedback on a shared workout"}
            </DialogDescription>
          </DialogHeader>
          <CreatorLink
            userId={selectedComment?.user_id}
            name={selectedComment?.author_name}
            className="font-bold"
          />
          <p className="break-words text-sm leading-6">{selectedComment?.body}</p>
          <Button
            onClick={() => {
              if (!selectedComment) return;
              const id = selectedComment.workout_id;
              setSelectedComment(null);
              onOpen(id);
            }}
          >
            Open workout
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MyCommunity({
  userId,
  onOpen,
  onLeaderboard,
}: {
  userId: string;
  onOpen: (id: string) => void;
  onLeaderboard: () => void;
}) {
  const mine = useQuery({
    queryKey: ["community", "mine", userId],
    queryFn: () => fetchCommunityWorkouts({ creatorId: userId, limit: PREVIEW_LIMIT }),
    staleTime: 60_000,
  });
  const summary = useQuery({
    queryKey: ["community", "my-summary", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_members_public")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle<CommunityMember>();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
  return (
    <div className="space-y-6">
      <SectionHeading
        title="My Community"
        description="Your shared workouts and contributions, all in one place."
      />
      {summary.isError ? (
        <LoadError />
      ) : summary.isPending ? (
        <Spinner />
      ) : (
        <div className="app-card p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Workouts shared", value: summary.data?.workouts_shared ?? 0 },
              { label: "Workouts completed", value: summary.data?.workouts_completed ?? 0 },
              { label: "Community score", value: summary.data?.score ?? 0 },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-2xl font-bold text-primary">{s.value.toLocaleString()}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
          <Button variant="outline" className="mt-5 h-11" onClick={onLeaderboard}>
            See the leaderboard <Trophy className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
      <h3 className="text-xl font-bold">My shared workouts</h3>
      {mine.isError ? (
        <LoadError />
      ) : !mine.data ? (
        <Spinner />
      ) : mine.data.length ? (
        <>
          <WorkoutGrid rows={mine.data} onOpen={onOpen} />
          <Button asChild variant="outline" className="h-11">
            <Link
              to="/shared-workouts"
              search={{
                ...browseSearch,
                creator: userId,
                creatorName: summary.data?.display_name || "Smarty member",
              }}
            >
              See all my shared workouts
            </Link>
          </Button>
        </>
      ) : (
        <Invitation
          icon={Dumbbell}
          title="No shared workouts yet"
          description="Create a workout, then use Share with community on that workout to inspire other members. Your private workouts stay private until you choose to share them."
        >
          <CreateLink />
        </Invitation>
      )}
    </div>
  );
}
