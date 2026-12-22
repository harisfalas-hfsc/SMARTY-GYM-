import { adminPartnerAttribution } from "@/lib/partners/partners.functions";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2,
  Search,
  Shield,
  RefreshCw,
  ClipboardList,
  ArrowLeft,
  User,
  Gift,
  ChevronLeft,
  ChevronRight,
  Ban,
  CreditCard,
  UserCheck,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  adminListUsers,
  adminSetRole,
  adminGrantPremium,
  adminRevokePremium,
  adminCreateComplimentaryMember,
  type AdminUserRow,
} from "@/lib/admin.functions";
import { AdminWorkoutsTab } from "@/components/admin/AdminWorkoutsTab";
import { AdminMemberDetail } from "@/components/admin/AdminMemberDetail";
import { formatDate } from "@/lib/date-format";
import { useFreeAccessMode } from "@/hooks/useFreeAccessMode";
import { COMPLIMENTARY_MONTH_OPTIONS, MIN_TEMP_PASSWORD } from "@/lib/complimentary";

type Filter = "all" | "subscriber" | "complimentary" | "gift" | "member" | "cancelled" | "partners" | "referred";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Everyone" },
  { key: "subscriber", label: "Paying subscribers" },
  { key: "gift", label: "Gift members" },
  { key: "complimentary", label: "Complimentary" },
  { key: "member", label: "Free members" },
  { key: "cancelled", label: "Cancelled" },
  { key: "partners", label: "Partners" },
  { key: "referred", label: "Referred" },
];

export function AdminUsersTab({ initialFilter = "all", initialMemberId }: { initialFilter?: Filter; initialMemberId?: string }) {
  const listUsers = useServerFn(adminListUsers);
  const setRole = useServerFn(adminSetRole);
  const grantPremium = useServerFn(adminGrantPremium);
  const revokePremium = useServerFn(adminRevokePremium);
  const createComplimentary = useServerFn(adminCreateComplimentaryMember);
  const partnerAttribution = useServerFn(adminPartnerAttribution);
  const [attribution, setAttribution] = useState<{ referred: Record<string, string>; partnerAccounts: Record<string, string> }>({ referred: {}, partnerAccounts: {} });
  useEffect(() => { void partnerAttribution().then(setAttribution).catch(() => {}); }, [partnerAttribution]);
  const [newOpen, setNewOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newMonths, setNewMonths] = useState<number>(1);
  const { freeAccessMode } = useFreeAccessMode();

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [logbookFor, setLogbookFor] = useState<AdminUserRow | null>(null);
  const [detailFor, setDetailFor] = useState<AdminUserRow | null>(null);
  const [monthsById, setMonthsById] = useState<Record<string, number>>({});

  const monthsFor = (id: string) => monthsById[id] ?? 1;
  const setMonths = (id: string, value: number) =>
    setMonthsById((prev) => ({ ...prev, [id]: Math.max(1, Math.min(36, value)) }));

  async function reload() {
    setLoading(true);
    const r = await listUsers({ data: { search: search.trim() || undefined } });
    if ("error" in r) setMessage(r.error);
    else {
      setUsers(r.users);
      if (initialMemberId) setDetailFor(r.users.find(u => u.id === initialMemberId) ?? null);
    }
    setLoading(false);
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(
    () => ({
      all: users.length,
      subscriber: users.filter((u) => u.membership === "subscriber").length,
      complimentary: users.filter((u) => u.membership === "complimentary").length,
      gift: users.filter((u) => u.membership === "gift").length,
      member: users.filter((u) => u.membership === "member").length,
      cancelled: users.filter((u) => u.cancellation_status).length,
      partners: users.filter((u) => attribution.partnerAccounts[u.id]).length,
      referred: users.filter((u) => attribution.referred[u.id]).length,
    }),
    [users, attribution],
  );

  const rows = filter === "all" ? users : users.filter((u) =>
    filter === "cancelled" ? Boolean(u.cancellation_status)
    : filter === "partners" ? Boolean(attribution.partnerAccounts[u.id])
    : filter === "referred" ? Boolean(attribution.referred[u.id])
    : u.membership === filter);

  async function act(fn: () => Promise<{ error?: string } | unknown>, ok: string) {
    setBusy(true);
    const r = (await fn()) as { error?: string };
    setBusy(false);
    setMessage(r?.error ?? ok);
    await reload();
  }

  if (detailFor) {
    return <AdminMemberDetail userId={detailFor.id} onBack={() => setDetailFor(null)} />;
  }

  if (logbookFor) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setLogbookFor(null)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to members
        </Button>
        <AdminWorkoutsTab
          userId={logbookFor.id}
          title={`Workouts — ${logbookFor.name || logbookFor.email}`}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && reload()}
            placeholder="Search by email or name"
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={() => void reload()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {FILTERS.map((f) => (
          <Button
            key={f.key}
            size="sm"
            className={f.key === "all" ? "col-span-2 justify-self-start" : "w-full sm:w-auto"}
            variant={filter === f.key ? "default" : "outline"}
            onClick={() => setFilter(f.key)}
          >
            {f.label} ({counts[f.key]})
          </Button>
        ))}
      </div>

      {filter === "complimentary" && (
        <div className="rounded-2xl border bg-card p-4">
          {!newOpen ? (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Gift className="mr-1 h-4 w-4" /> Add complimentary member
            </Button>
          ) : (
            <div className="space-y-3">
              <p className="font-bold">New complimentary member</p>
              <p className="text-xs text-muted-foreground">
                They receive the usual verification email. After verifying, they sign in with this temporary password and must choose their own.
              </p>
              <Input type="email" placeholder="Member email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
              <Input type="text" placeholder={`Temporary password (min ${MIN_TEMP_PASSWORD} characters)`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                {COMPLIMENTARY_MONTH_OPTIONS.map((m) => (
                  <Button key={m} size="sm" variant={newMonths === m ? "default" : "outline"} onClick={() => setNewMonths(m)}>
                    {m === 12 ? "12 months (1 year)" : `${m} ${m === 1 ? "month" : "months"}`}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void act(async () => {
                      const r = await createComplimentary({
                        data: { email: newEmail, password: newPassword, months: newMonths, origin: window.location.origin },
                      });
                      if (!("error" in r)) {
                        setNewEmail("");
                        setNewPassword("");
                        setNewOpen(false);
                      }
                      return r;
                    }, `Complimentary member created — ${newMonths} ${newMonths === 1 ? "month" : "months"} of free access. Verification email sent.`)
                  }
                >
                  {busy ? "Creating…" : "Create member"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setNewOpen(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {freeAccessMode && (
        <p className="rounded-2xl border border-amber-500 bg-amber-500/10 p-3 text-sm">
          Free Access Mode is ON — every signed-in member has full access right now, whatever their
          membership below says. Complimentary months you grant here stay recorded and take effect
          again the moment you switch paid mode back on.
        </p>
      )}

      {message && <p className="text-sm text-muted-foreground">{message}</p>}

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No members found.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((u) => (
            <div key={u.id} className="rounded-2xl border border-coach-line bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{u.name || "No name"}</p>
                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {attribution.partnerAccounts[u.id] && <Badge className="gap-1">Partner</Badge>}
                  {attribution.referred[u.id] ? (
                    <Badge variant="outline" className="border-primary/60 text-primary">via {attribution.referred[u.id]}</Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">Organic</Badge>
                  )}
                  {u.is_admin && (
                    <Badge variant="secondary" className="gap-1">
                      <Shield className="h-3 w-3" /> Admin
                    </Badge>
                  )}
                  {u.membership === "subscriber" && (
                    <Badge className="gap-1">
                      <CreditCard className="h-3 w-3" /> {u.membership_plan === "lifetime" ? "Lifetime" : "Subscriber"}{u.membership_plan === "annual" ? " · Annual" : u.membership_plan === "monthly" ? " · Monthly" : ""}{u.membership_price ? ` ${u.membership_price}` : ""}
                    </Badge>
                  )}
                  {u.membership === "complimentary" && (
                    <Badge variant="secondary" className="gap-1">
                      <Gift className="h-3 w-3" /> Complimentary
                    </Badge>
                  )}
                  {u.membership === "gift" && <Badge className="gap-1"><Gift className="h-3 w-3" />Smarty Gift</Badge>}
                  {u.membership === "member" && <Badge variant="outline">Member (free)</Badge>}
                  {u.cancellation_status && <Badge variant="outline">{u.cancellation_status === "ended" ? "Subscription ended" : "Auto-renewal off"}</Badge>}
                  {u.membership_status === "past_due" && (
                    <Badge variant="destructive">Payment failed</Badge>
                  )}
                  {u.wod_subscribed && <Badge variant="outline">WOD</Badge>}
                  {u.profile_complete ? (
                    <Badge variant="outline" className="gap-1 border-emerald-500/50 text-emerald-600 dark:text-emerald-400">
                      <UserCheck className="h-3 w-3" /> Profile complete
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1 text-muted-foreground">
                      <UserX className="h-3 w-3" /> No profile
                    </Badge>
                  )}
                </div>
              </div>

              {u.gift_sender && <p className="mt-2 text-xs text-muted-foreground">Gifted by {u.gift_sender}</p>}
              {u.cancellation_status && <p className="mt-2 text-xs text-muted-foreground">{u.cancellation_status === "ended" ? "Subscription ended" : "Paid access until"}: {u.cancellation_until ? formatDate(u.cancellation_until) : "—"}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                <span>Workouts: {u.workouts}</span>
                <span>Joined: {formatDate(u.created_at)}</span>
                <span>
                  {u.membership === "member"
                    ? "No active membership"
                    : `Access until: ${u.membership_until ? formatDate(u.membership_until) : "—"}`}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setDetailFor(u)}>
                  <User className="mr-1 h-4 w-4" /> Member profile
                </Button>
                <Button size="sm" variant="outline" onClick={() => setLogbookFor(u)}>
                  <ClipboardList className="mr-1 h-4 w-4" /> Workouts ({u.workouts})
                </Button>
                <span className="flex items-center gap-1 rounded-xl border p-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    aria-label="Fewer months"
                    disabled={busy || monthsFor(u.id) <= 1}
                    onClick={() => setMonths(u.id, monthsFor(u.id) - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="w-24 text-center text-sm font-semibold">
                    {monthsFor(u.id)} {monthsFor(u.id) === 1 ? "month" : "months"}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    aria-label="More months"
                    disabled={busy || monthsFor(u.id) >= 36}
                    onClick={() => setMonths(u.id, monthsFor(u.id) + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      const months = monthsFor(u.id);
                      void act(
                        () => grantPremium({ data: { userId: u.id, months } }),
                        `${months} complimentary ${months === 1 ? "month" : "months"} added — free access, no charge and no effect on revenue.`,
                      );
                    }}
                  >
                    <Gift className="mr-1 h-4 w-4" /> Give free access
                  </Button>
                </span>
                {u.membership !== "member" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      act(
                        () => revokePremium({ data: { userId: u.id } }),
                        "Membership access removed in the app. Paid subscriptions must also be cancelled in the Revenue section.",
                      )
                    }
                  >
                    <Ban className="mr-1 h-4 w-4" /> Remove access
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    act(
                      () => setRole({ data: { userId: u.id, makeAdmin: !u.is_admin } }),
                      u.is_admin ? "Admin access removed." : "Admin access granted.",
                    )
                  }
                >
                  <Shield className="mr-1 h-4 w-4" />
                  {u.is_admin ? "Remove admin" : "Make admin"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
