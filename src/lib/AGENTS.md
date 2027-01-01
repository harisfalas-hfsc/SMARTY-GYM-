- blog-admin.functions.ts reuses the weekly generator's link validator, read-time and cover storage; AI drafts return unsaved — why: manual and AI articles match and nothing publishes without Save.
- Workout, Blog and Ritual PDFs share nativePdfDocument with white-paper tokens, Unicode text pagination, hyperlinks and embedded photos; Word uses explicit text colors — why: readable records independent of the app theme, without screenshot overlap.
- Download loading uses export-timing progress watchdogs rather than total batch deadlines — why: stalled reads stop but healthy large selections keep progressing.

- Workout document downloads stream one workout at a time with per-workout compressed JPEG/object-URL cleanup and optional pictures; no aggregate HTML-size cutoff — why: large exports do not retain the entire photo library in browser memory.
- Offline workout HTML batches: each workout is its own self-contained HTML (media embedded via offline-html-assets, bytes cached once on browser-private disk) streamed one by one into ZIP parts of ≤1.5 GB HTML each (auto-saved Part 01, 02…) by createHtmlArchiveWriter; no media folder; linked mode unchanged — why: every file can be shared or moved alone, without holding the library in memory, and every ZIP stays under the 4 GB limit Windows enforces.

- Exercise guide titles/descriptions/intent phrases come only from src/lib/seo/exercise-meta.ts — why: all 1,300+ guide pages share one tested search formula.

- Membership plans (price IDs, amounts, labels, plan-from-price) live only in src/lib/membership-plans.ts; checkout, notices, partner shares and admin badges read it, and each subscription row stores the amount its member pays (amount_cents) — why: all plans stay consistent everywhere and members on an earlier price keep seeing their own.
- Lifetime is a one-time payment saved as the member's stripe subscription row (price membership_lifetime, no period end) by lifetime-membership.server.ts from the payments webhook, which also stops that member's renewing SmartyGym subscriptions — why: every existing access check and paid-member rule covers it with no second access path.

- Blog article author/brand attribution (titles, descriptions, key phrases, author schema, AI guide lines, profile hasPart) comes only from src/lib/seo/blog-author.ts — why: every article names Haris Falas and SmartyGym the same way everywhere.

- Account/Lifetime messages share membership-message-content; account upgrade invitations use the existing Resend sender, Lifetime receipts use managed sending, and service-owned app_metadata records completion independently of deletable inbox rows. Why: promotional mail is separated from action-only sending and retries cannot repeat completed welcomes.
- Monthly/Annual switches are Stripe subscription schedules built only by plan-switch.server.ts (current phase kept, next phase at period end, no proration) with rules in plan-switch.ts; the request is mirrored on the subscription row (pending_price_id/pending_change_at) and cleared by the payments webhook — why: no mid-period charges or refunds, and My account and reminders read one saved state.

- Coach allowance uses the service-owned completed generation ledger scoped to the authenticated user; administrator exemption is server-verified and public copy receives only the current numeric Admin Rules allowance. Why: saved copies and manual builds cannot consume Coach quota, and public pages never expose private settings.

- Gift expiry notices use the existing hourly dispatcher and service-only gift_expiry_sends for leased, independent inbox/email completion; invitation email uses Resend with suppression and gift opt-out. Why: deleting inbox notices cannot resend them and membership invitations stay outside action-only email sending.

- blog_articles.origin (weekly/commissioned/admin) decides article ownership: the weekly generator's repeat guard counts only weekly rows, the Sunday email job skips admin rows, and Admin Blog announcements go through blog-announce.server.ts with separate email/inbox channels and the shared per-member dedupe keys — why: Admin articles never block or double-send the scheduled jobs.
