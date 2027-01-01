# Roadmap

## Smarty Gift expiry and continuation
- [x] Add paired ending and ended notices with independent email/inbox completion, existing hourly scheduler and Admin on/off plus Run now; skip subscribed members and administrators, honor suppression and gift email opt-out, never change billing.
- [x] My account retains the expired gift date and pricing action. All 778 tests pass; previews and isolated expired-member responses checked at 384px and 1280px, actual administrator account unchanged and real empty Admin run succeeds. Switch tested off/on and restored ON. No real gifts exist, so no real recipient email/push delivery exercised; publish required.

## Greek introduction video
- [x] Generated male Greek narration from the exact supplied script; audio decodes successfully and is delivered for owner review. Owner approved narration and ten-part storyboard. All 819 caption words checked in the timed sketch preview.
- [x] Realistic previews and render approved. Ten HD clips generated without retries. 113 caption cues verified against all 819 original words.
- [x] Delivered 320-second 1080x1920 H.264/AAC film with ten approved generated clips, founder portrait, moving app screens and 113 exact-script Greek caption cues. All 7680 frames decoded and all scene samples visually inspected; no paid retries. Full subjective narration/visual sync awaits owner viewing.

## Browser notifications and account deletion warning
- [x] Show the reason browser notifications cannot be enabled beneath the switch; add Monthly, Annual and Lifetime deletion warnings to My account and its confirmation.
- [x] Checked the actual administrator account on a mobile screen without deleting anything. Six focused tests and all 762 tests pass; build OK.
- [ ] Browser notifications need the Firebase connection updated with Include web push and the public browser values. The owner declined the connection update prompt; no device delivery verified.

## Coach generation allowance
- [x] Make administrators unlimited, count only completed Coach generations for members and load current Admin Rules allowance in Account, FAQ, Terms and support replies.
- [x] All 756 tests pass and compilation passed. Actual administrator Account shows Unlimited; FAQ and Terms show the current allowance 2. Changed allowances 4, 5 and 6 and Coach-only counting are exercised by regression tests, not live setting changes. Independent review clean. No real workouts generated or settings changed; publish required.

## Account and Lifetime messages
- [x] Add once-only first verified account welcome, Premium invitation and pricing link, and independent Lifetime purchase confirmation for new buyers and upgrades; matching inbox, admin automation and existing email design.
- [x] Verified eligibility, delayed verification, retry/deduplication and switches with tests; both templates inspected at 384px and desktop, prices/links/no overflow checked. Actual Admin shows both switches ON. Both clearly labelled email examples accepted for the owner personal Gmail, Lifetime acceptance also confirmed in managed logs. No purchase, account welcome flag or membership changed in testing. Automatic live triggers require publication and a future verified signup/payment.

## Membership visual identities
- [x] Keep Monthly blue, distinguish Annual in platinum and Lifetime in gold on the pricing card, selector and action. Keep the Lifetime Best value badge; preserve prices, access and checkout behavior.
- [x] Checked all three selections at 360px and 384px mobile light/dark and 1280px desktop: correct price, matching distinct colors, Lifetime-only badge and no horizontal overflow. Screenshots inspected, build OK. Prices, membership access and payment logic untouched; no purchase attempted.

## LCP loading improvements
- [x] Measure real visitor p75 LCP and first-response times, inspect phone and desktop image requests.
- [x] Prioritize first-screen photos, preload desktop/tablet homepage photos only on matching screens, and prevent hidden desktop/tablet hero requests from competing on phones. Preserve daily mobile workout photos without flashing the old feature cover, design, content and workout rules.
- [x] Browser checked phone (394px), tablet (820px) and desktop (1280px): actual daily photo, correct eager/high priorities, no hidden desktop hero request on phones/tablets, working carousel navigation and first Blog cover. Screenshots inspected, all 726 tests pass and build OK. Real visitor p75 improvement is not yet measurable: publication and new readings required. First-response delays remain in the measured baseline and were not changed by this image-only optimization.

## Christmas and New Year greetings
- [x] Two yearly greetings (25 December, 1 January) to every account at 09:00 in its own time zone: inbox, phone notification and matching email, no member opt-out, listed in Admin Cron jobs with switch, hour, editable message and history.
- [x] 721 tests pass, build OK. Admin cards (ON, 09:00, standard message) and the inbox greeting with its button checked at 384 and 1280 wide; both emails rendered and inspected; read-only dry run over the 34 real accounts: all due at 09:00 Cyprus on each date, none today. No real greeting email or phone notification was sent. Publish required before 25 December.

## Mobile title keyword consistency
- [x] Highlight an existing keyword across shared page headers, legal pages, visitor previews and standalone customer page titles. Preserve all wording, existing highlights, sizing, layouts and desktop appearance.
- [x] Checked 25 pages in mobile light/dark and desktop, both personalized workout creator modes and actual article, exercise and workout detail titles. Title text remains unchanged, desktop colors are preserved and the WOD title stays on one line. All 711 existing tests pass and preview build OK. Individual thousands of detail pages and installed-device view not separately exercised; publish required.

## New prices and Lifetime membership
- [x] Monthly €6.99, Annual €49.99, Lifetime €119.99 once: checkout, access, pricing page three-way selector (phone-friendly), every page and text that mentions prices, partner shares, admin views. Current members keep their €9.99 (confirmed by Haris).
- [x] 702 tests pass, build OK. Pricing page checked at 360, 394 and 1280 wide (all three choices, no overflow). Real test-card Lifetime purchase by a temporary test member reached the confirmation page; the updated payment handler (replayed locally, the hosted test endpoint still ran the previous version) saved Lifetime with no end date, the account page showed it without a cancel button and a second purchase was refused. Not exercised: Lifetime bought by a member with a running subscription (renewal stop), refund, partner share on Lifetime, live payments. Publish required for live prices.

## Consistent unboxed page introductions
- [x] Match shared page descriptions to Smarty Community on mobile and desktop, including custom Workout of the Day and Contact introductions. Preserve content cards, photos and functionality.
- [x] Checked 21 signed-in pages at 394px light/dark and 1280px desktop, both workout creator modes and three visitor pages. Introductions are unboxed, no settled horizontal overflow or page errors; screenshots inspected, all 699 tests pass and preview build OK. Existing photos/content cards preserved. Installed apps and every individual article/workout page not separately tested; publish required.

## BLACKROLL-inspired Smarty Community
- [x] Replace community carousels with shared Feed, Discover, Leaderboard and My Community tabs, clear actions and real content only.
- [x] Browser checked all four tabs at 384px light/dark and 1280px desktop, reload persistence, category filtering, visitor membership dialog, empty invitations and signed-in own shared workouts/statistics. All 699 existing tests pass and preview build OK. No community records or ranking/access rules changed; installed-device view not separately tested, publish required.

## Mobile dark surface contrast
- [x] Apply a shared near-black canvas and neutral gray cards/menus without changing light mode, desktop, layouts or feature colors.
- [x] Browser checked Home, Pricing, Terms, Privacy, Blog/list/article, an exercise guide, Logbook, Account and a public workout preview at 384px. Light and 1280px desktop tokens unchanged; no page errors, preview build OK. Member workout player remains behind the owner's health waiver, not accepted; individual thousands of pages and installed-device behavior not exercised. Publish required.

## Workout Structure & Session Anatomy guide
- [x] Add a distinct Training Hub guide about exercise order, sets, reps, rest and category-appropriate session structure, preserving generation rules and existing pages.
- [x] Training Hub opens the guide and its workout-creator link on desktop and mobile; title, description, canonical and FAQ expansion verified. Direct phone load has no horizontal overflow; 26 SEO tests pass and preview build OK. Existing workout rules and records unchanged; publish required.

## Full-library offline HTML player
- [x] Package every selected workout with deduplicated local binary animations and covers; retain complete standalone player and original content, without account writes.
- [ ] Verify full 583-workout download and extracted player with network disabled; run export tests and check preview health.

## Combined-muscle Full Gym generation
- [x] Bound combined Main to six and choose a legal equipment-family subset with capacity for Main and Finisher; preserve all existing safety and section checks. Advanced combination availability is checked within the actual muscle, never against unrelated shoulder movements.
- [x] Real signed-in 60-minute Advanced Arms + Shoulders requests generated and named for Muscle Building (phone) and Strength (desktop), then read back with complete sections in administrator preview; no browser errors. Member view correctly retains the existing health waiver, which was not accepted on the owner's behalf. Two new verification workouts saved; existing customer workouts and training logs unchanged. Publishing required.

## Native Blog and Ritual PDFs
- [x] Replace screenshot pages with shared native Unicode text, embedded pictures, links and pagination without changing saved content or Word/HTML exports. App-owned cover URLs resolve on the current host to avoid preview cross-origin failures.
- [x] Real signed-in single/selected Blog and single/all-180 Ritual PDFs downloaded. Extracted single-item text contains every original editor line; all 180 Ritual titles present. All five single-item PDF pages inspected: readable paper/ink, intact cover, no clipping or overlap. Eight targeted tests pass; preview build OK, no browser runtime errors. Physical PDF apps and whole-Blog export unverified; no records changed, publish required.

## Presentable native workout documents
- [x] Follow-up formatting sweep: re-read both workout lists (individual/selected/all), both previews, member-profile/Logbook entry points, shared document generator, admin read functions and job registry. Every workout PDF/Word path uses the corrected generator; no additional workout formatter or scheduled/database document generator exists. Fresh filtered/preview PDFs confirm native complete text; eight targeted tests pass. Blog/Ritual PDFs still use screenshot generation and brand-guide PDFs intentionally preserve page appearance; left unchanged as outside this workout-only request. Exercise PDF uses native text. Profile entry points checked by code only; physical Word/Acrobat apps and whole-library export remain unverified.
- [x] Replace screenshot-based PDF pages with selectable Unicode text, wrapping, pagination, hyperlinks and embedded cover photos; Word uses explicit dark text on white paper independent of screen mode.
- [x] Real signed-in individual Smarty/member and selected-two PDFs downloaded; text extraction confirms complete instructions/tips and native text, not paragraph images. Word package validation passed; rendered both Word documents and every PDF page, confirming white paper, readable dark text, embedded covers and no clipping/overlap. 616 tests pass and preview build OK. Original screenshot clipping and theme-dependent Word colors removed. Physical Microsoft Word/Acrobat apps and whole-library export remain unverified; Word pagination may reflow. No training records changed; publish and re-download required.

## Workout download delay and direct actions
- [x] Sweep: read Smarty/member card menus, previews, selected/all-filtered controls, both member-profile archive entries, admin read functions, shared PDF/Word/HTML preparation and delivery, plus job registry; no scheduled/database export function exists. Fixed unbounded tool/font/HTML waits and replaced the total member-loading deadline with a progress watchdog so healthy batches continue. Real card/menu, preview, all-filtered, selected-two PDF, Word and animated HTML downloads saved; profile entries verified by code reuse, not separately driven. 616 library tests pass and preview build OK. Installed-device delivery, entire-library exports and the original two-minute stall remain unverified; Word may reflow pages. No records, permissions, settings or schedules changed; publish required.
- [x] Real selected phone-sized PDF took 13 seconds before the fix; remove repeated whole-app capture, add progress/cancellation and picture/render deadlines. The reported two-minute stall was not reproduced.
- [x] Word/PDF menu actions added directly to Smarty/member cards. Actual signed-in individual and selected PDFs and Word files saved in approximately 0.6–2 seconds; cover, complete prescriptions/instructions/tips and PDF pages inspected. Six regression tests pass; preview build OK. Phone-sized browser and desktop verified, not installed-device delivery; no customer records changed. Publish required.

## Admin workout Word and PDF records
- [x] Add individual and selected/all-filtered exports in both workout archives, preserving covers and all workout content without writes.
- [x] Actual signed-in Smarty/member Word and PDF downloads verified; embedded cover and complete prescriptions/instructions/tips inspected, PDF pages and Word rendering checked. Two-selected phone PDF downloaded without overflow; eight preservation/selection tests and preview build pass. Entire-library export and installed-device delivery not exercised; very large exports require batches. Microsoft Word can reflow pagination; no customer records changed.

## Transparent lower photo briefing
- [x] Remove the desktop briefing surface/borders/blur, keeping photo-readable details and feature colors in both themes; place it slightly above the photo bottom, preserving mobile. Keep the image-to-page fade below the briefing for light-mode readability.
- [x] Actual signed-in desktop/mobile dark/light rotation and expanded Insights checked, screenshots inspected, no browser errors; 616 tests pass and preview build OK. No customer data changed; publish required.

## Restore desktop photos with wide briefing
- [x] Restore the original rotating homepage photos/headline, replacing the old buttons with a full-section-width integrated briefing bar; mobile and other sections/controls unchanged.
- [x] Actual signed-in 1206×674 dark/light screenshots checked; photos rotate, briefing width matches the section's 1142px content width, old buttons absent. Desktop/mobile taps open expanded Insights, no browser errors; 616 tests pass and preview build OK. No customer data changed; publish required.

## Desktop homepage briefing and simplified controls
- [x] Replace only the desktop homepage rotating hero/buttons with the shared mobile briefing; preserve all following sections and mobile layout.
- [x] Remove desktop More from bottom navigation and Coach/notifications from header; preserve header menu, avatar Inbox, check-in reminder and bottom Coach.
- [x] Actual signed-in desktop/mobile homepage checked at 1206×674 and 384×714; briefing opens expanded Readiness in Insights, avatar Inbox and bottom Coach work, mobile retains More, no browser errors. 616 tests pass and preview build OK; customer data unchanged, publish required.

## Dark defaults and cross-theme visibility
- [x] Default mobile/desktop to dark before hydration and in the shared provider; preserve independent saved light/dark choices and native splash behavior.
- [x] Make desktop homepage section words visible in both appearances using the shared contrast token, without layout changes; improve brand-button/count text and readiness/equipment labels without changing brand hues.
- [x] Checked 30 public pages in both modes at 384/1280px, plus real signed-in Home/Logbook/Account/Check-ins/creator; homepage section screenshots inspected, no member-flow browser errors, 616 tests pass and preview build OK. Brand blue remains intentionally unchanged on light surfaces; this is not a claim of full WCAG compliance. Installed-device behavior unverified; publish required. No customer data changed.

## Expandable Logbook workout history
- [x] Match Insights disclosure for the workout list, collapsed by default, with existing filters inside and bounded history scrolling; Calendar/Progress unchanged.
- [x] Actual signed-in phone/desktop expansion, Completed filtering, reset and collapse verified; screenshots checked, no browser errors, 25 Logbook tests pass and preview build OK. No customer records changed; installed-device behavior unverified; publish required.

## Normal startup and briefing Insights access
- [x] Delete the automatic arrival floor and all opening paths; preserve manually opened Smarty Coach.
- [x] Greeting, date, readiness, calendar and summary links target expanded, visible Insights directly; router hash is observed and header clearance preserved.
- [x] Actual visitor and signed-in phone/desktop startup show no arrival dialog. All four phone briefing tap paths opened expanded visible Insights, and manual Coach worked on both viewports without browser errors. All 613 tests pass; preview build OK. No customer data changed. Installed-device behavior unverified; publish required.

## Readiness bands and homepage-only rotation correction
- [x] Apply red 0–3, blue 4–7, green 8–10 score-color bands everywhere without changing scoring.
- [x] Keep smooth two-second rotation ONLY in the mobile homepage carousel; restore each workout's own static picture in arrival, WOD cards and all other contexts; desktop feature pictures static. Supersedes broader rotation scopes below.
- [x] All 613 tests pass and preview build OK. Actual signed-in phone homepage alternates two photos; phone/desktop arrival and WOD-page pictures stay loaded and unchanged over 4.4 seconds, with no rotating frames outside the mobile homepage or browser errors. No customer records changed; installed-device behavior unverified; publish required.

## Smooth mobile WOD picture transition
- [x] Mobile homepage, arrival and WOD-page pictures share an 850ms left-to-right slide every 2 seconds, keeping the previous photo until the next is decoded; reduced-motion uses a gentle fade. Actual signed-in phone animation and roughly 2000ms intervals verified with moving/settled screenshots; desktop homepage, arrival and WOD cards remain static. All 613 tests pass and preview build OK. Installed-device behavior remains unverified; publish required. Customer records unchanged.

## Mobile-only WOD photo correction
- [x] Restored original static desktop feature/header pictures and each workout's static desktop card photo.
- [x] Actual phone homepage, both arrival cards and both WOD-page cards alternate daily photos every 1.5 seconds, including reduced-motion mode with discrete swaps; screenshots show both photos. Mobile loading uses no old cover. At 1280×1800 all corresponding pictures stay static and loaded, with no browser errors. All 613 tests pass and preview build OK. Installed-device behavior not separately checked; publish required. No customer records changed.

## WOD rotation and readiness colors
- [x] Initial feature-only rotation verified; superseded by the mobile-only correction above, which includes arrival and WOD cards and restores static desktop pictures.
- [x] Shared red 0–5, blue 6–7 and green 8–10 tones for scores, rings and labels in homepage, arrival, Coach, Insights, Training Load and self-rating. Existing scoring/calibration unchanged. Real account 6/10 blue verified on phone/desktop Arrival, Coach and expanded Insights; red/green bands covered by tests, not actual account score changes. All 610 tests pass, preview build OK. No customer records changed; publish required.

## Continuous check-ins and readiness prompts
- [x] Extend morning to 05:00–19:00 and evening to 19:00–05:00 in the member's timezone; overnight evening answers belong to the preceding day. Update existing explanations and reminder text without changing scheduled cadence.
- [x] Share missing-check-in reminders across arrival, Smarty Coach and both creator modes; keep reminders optional and missing readiness uncalibrated. Refresh open floors on focus and each visible minute.
- [x] All 603 tests pass and preview build OK. Temporary Premium member's actual morning save refreshed Arrival/Coach and read back; overnight evening save read back under the preceding date. Both creator modes, Later dismissal, Coach prompt, visitor exclusion and phone/desktop layouts checked. Temporary account and its check-in/subscription removed; customer training records untouched. Installed-device behavior not separately exercised; publish required.

## Workout of the Day explanation
- [x] Update arrival title and link to /wod; link the WOD introduction to a standalone explanation page, without Discovery changes.
- [x] Explain planning, periodization, energy systems, training load and recovery in the existing page style. Both link journeys and return link verified at 384×714 and 1280×1800; no settled overflow or browser errors, 596 tests pass and preview build OK. No training records changed; publish required.

## Background SEO clarification — zero visual changes
- [x] Enriched existing application schema and homepage/FAQ metadata with factual membership, custom lifting and brand identity; visible FAQ and all rendering code remain unchanged. No hidden FAQ questions, unsupported split-planner claims or visual changes.
- [x] Corrected the existing three AI-readable guides; crawler permissions, indexing infrastructure, founder credentials and private-data boundaries preserved. All 585 tests pass and build OK; mobile/desktop visible text unchanged, FAQ schema unchanged, actual pages inspected after closing Coach. Mobile captures and desktop FAQ pixel-identical; desktop homepage comparison affected by existing dynamic arrival state. Publish required; future crawler interpretation/ranking not guaranteed.

## Check-in freshness sweep
- [x] Refresh all open calendar details, readiness, coaching, Progress, admin activity and current Insights after morning/night saves; preserve sent reports, schedules, permissions, examples and training records.
- [x] Cache/event, check-in, readiness and Insights tests passed (58); real account morning check-in read-back and open calendar/Insights notification refresh checked, preview build OK. No actual check-in submitted/edited during verification; installed app and cross-device refresh unverified.

## Mobile homepage weekly training strip
- [x] Add device-local date/greeting and Monday–Sunday circles above Explore, highlight today and actual recorded training, and link members to the Logbook calendar and visitors to sign-in; desktop unchanged.
- [x] 18 date/activity and existing Logbook tests passed; real signed-in mobile tap opens Calendar, visitor tap opens sign-in, seven circles/one today marker and desktop exclusion checked; screenshots inspected, no browser errors and preview build OK. Existing account has no displayed completions this week; recorded-day rendering covered by unit tests, not a real completed-session UI check. No training records changed; rituals have no existing completion record to display.

## Seven evidence-based blog articles
- [x] Published all seven requested topics together with research sources, existing category links, cross-article links, search descriptions and seven existing topic-relevant photos cropped to 1200×630.
- [x] One combined announcement: 29 emails accepted by the existing sending service, 29 inbox messages and paired push requested. Existing per-article email dedupe records cover this batch so the unchanged scheduled email job does not repeat the seven articles for those recipients. Individual mailbox/push receipt is not verified.
- [x] All seven articles reachable on smartygym.com and verified in the local browser with rendered covers, unique titles and self-referencing canonicals. Category links checked; WOD link corrected to /wod. Desktop/mobile article screenshots and the requesting account's expanded inbox message inspected. 15 existing announcement/scheduler tests passed; preview build OK. No scheduled-job code, schedules or training records changed.

## Mobile page introduction consistency
- [x] Put existing customer page descriptions in a shared mobile-only introduction card; shorten long mobile introductions and match Workout of the Day without changing desktop or administrator headers.
- [x] Verified all eight named pages, both creator modes, Tools, Blog, Library, About and Inbox at 384px with the requesting account; five desktop introductions remain undecorated. Screenshots inspected, 568 tests passed, preview build OK; no training data changed.

## Gym-floor workout player
- [x] Replace variable controls with fixed demonstration, prescription, action and bottom-button zones; preserve existing tracking and correct original exercise indices for recap parity. Real signed-in read-only Cable Press Mass preview checked at 384×714 and 1280×1800; primary anchor unchanged through set/rest. Kinetic Vortex Tabata timer/pause, interval 1 → 10s rest → interval 2 checked. Weight 20kg retained; all 568 tests pass, preview build OK; no training data changed.
- [ ] Verify a real saved set and Logbook read-back (blocked: requesting account has a PAR-Q health waiver; not accepted on the user's behalf. Read-only administrator preview verified instead). Installed-device wake lock/audio remain unverified.

## Mobile native homepage and page accents
- [x] Rebuild mobile homepage with the three-photo training carousel, four quick actions, Coach card, three live featured workouts and existing footer/navigation; real visitor and member screenshots checked at 394px, Coach tap opens the existing floor and member Logbook tab is visible.
- [x] Apply semantic colorful mobile icons/steps, founder and Gym highlights, vivid Gift photo and persistent Shared Workouts filters; About/How/Contact/Gift/Library/Community/creator checked, filters stay at y=56 while scrolling and select/reset update the existing query.
- [x] Match mobile Home/category/WOD photo geometry and controls while keeping functional Community panels intact; desktop Home/Contact/catalogue/Shared checked at 1280px, no horizontal overflow or runtime errors. Real member Coach, creator, WOD and Logbook loaded; 563 tests passed and preview build OK. No saved training or database changes; installed-app delivery not exercised.

## Mobile bright-white appearance
- [x] Default mobile to light independently of desktop; bright-white shared surfaces, neutral controls/circles/dots, branding-only blue. Visitor Home/Workouts/Blog/FAQ/Tools/Shared and real member Coach/Account/Logbook/Check-ins checked at 384px; mobile toggle persistence and desktop default/saved preference independence verified; 563 tests pass, preview build OK. Installed-app startup not exercised.

## Shared card styling
- [x] Apply one neutral Coach-style shell to shared and custom cards on mobile/desktop; preserve controls, content and existing grids. Public Home/catalogue/Shared/FAQ/About and real member Logbook/Account/Check-ins checked at 394/1280px; 558 tests pass and preview build OK.

## Coach arrival and alignment
- [x] Restore blue circles on header controls in both views; browser computed borders match the brand blue for Coach, Account and Inbox.
- [x] Open Coach immediately on arrival and auth account changes in both views, preserving close and navigation. Real visitor and restored signed-in arrivals and repeat arrivals checked at 394/1280px; actual password sign-in transition not exercised.
- [x] Widen desktop Coach and use consistent full-width section rows with equal 80px topic controls; desktop/mobile screenshots and topic expansion checked. All 558 tests pass; build OK.

## Restore CI verification
- [x] Resolve the seven workout-check failures: restore Cardio/Challenge core exclusion, align Strength workout checks with the existing priority gate, and update obsolete test expectations without adding aliases or disabling CI. All 537 tests across 78 files pass; preview build OK. No saved workouts or member history changed; hosted GitHub Actions rerun not observed.

## Cancellation alerts and member identification
- [x] Add instant SMARTYGYM admin emails for cancellation and auto-renewal-off, scoped to this app's live subscription and deduplicated by Stripe event. A clearly labelled owner test email was sent and confirmed in managed delivery logs; actual cancellation delivery requires publishing and a future Stripe event, no real subscription cancelled in testing.
- [x] Add Cancelled member filter and clickable Revenue card; real signed-in Admin navigation displayed four members (one ended, three auto-renewal-off), profile opening worked; desktop/mobile checked with no overflow/runtime errors. All 531 tests passed; build OK.
- [ ] Stop SMARTY WORKOUT from emailing about another app's subscriptions (requires changes in that project's own webhook; not a Stripe mailbox setting).

## Agent integrations
- [x] Add OAuth consent, read-only exercise search/own workout summaries and exercise-page WebMCP reads/open actions. Manifest generated; anonymous MCP rejected (401); real OAuth approve/code exchange and both tools succeeded with a trusted-origin test relay (localhost is not an allowed provider origin). Deny handler and already-approved redirects exercised; hosted flow remains unverified until republish. Existing Cloud/email-password auth preserved; OAuth enabled. No training records changed.

## Right-side announcements
- [x] Add Smarty Gift blur/blocking background on desktop/mobile and mobile-only sequential countdowns; preserve desktop timing and panel appearance. Real browser checks at 384×658 and 1280×1800 confirmed 8px blur, blocked page/scroll, dismiss/reopen/Escape and gift-page link. Mobile Gift stayed alone beyond Diet's former opening time; Diet opened 10.4 seconds after Gift closed. Desktop announcements retained independent timing. All 506 tests passed; build OK. Not published.
- [x] Make Smarty Gift a continuous full-picture announcement with readable overlaid wording and unchanged size. Desktop 1206×634 and mobile 394×634 screenshots checked: image covers full panel, title/button fit, unchanged 280×283.875 / 280×332 dimensions, gift link works without runtime errors; 16 targeted tests and build passed.
- [x] Extend the Smarty Gift picture with title/message overlaid, preserving the existing desktop/mobile announcement dimensions. Browser measurements confirmed 280×283.875 desktop and 280×332 mobile unchanged; picture increased to 134.5/166.5px, image/title and gift link verified with no runtime errors. 16 targeted tests passed; build OK.
- [x] Move desktop app downloads to the upper-right area; add dismissible/reopenable Smarty Gift below after 15 seconds, or on mobile after 10 seconds; preserve Smarty Diet. Browser checks passed at 1206×634, 1280×1800 and 390×844: no panel overlap, original image rendered, dismiss/reopen and gift-page link worked with no runtime errors. Native-marked browser excluded app downloads; installed apps not tested. All 501 tests passed; build OK. No payment changes or publishing.

## Admin ritual and workout HTML downloads
- [x] Correct download dialog dismissal, remove Reader from workout HTML, and fix player frame/navigation positions. Real fresh admin downloads confirmed; all 15/17 slides plus backward navigation checked at 1280x1800, 1206x674 and 390x844 offline. Patched DOMPurify 3.4.17; security scanner cleared finding; 491 tests passed.
- [x] Add selected/all standalone ritual HTML downloads, preserving Word/PDF exports; real selected-two and all-180 ZIP archives downloaded and validated.
- [x] Add selected/all Smarty and member workout HTML downloads with embedded demonstrations and a read-only player without logging fields; existing selection/filter/pagination paths reused, originals unchanged.
- [x] Real admin exported Cable Press Mass and Cadence Ground Tempo; GIF frame counts checked, both opened offline at 1280/390px with exercise details, timers, navigation and completion, no logging inputs, overflow or runtime errors. 491 full-suite tests passed; latest build OK. Whole-workout-library ZIP and installed iOS delivery not exercised; oversized selections report a batch-download requirement.

## Admin exercise downloads
- [x] Add admin-only search and complete exercise previews with original GIF, embedded animated HTML, static PNG and PDF downloads. Real signed-in Dead Bug exports downloaded and inspected; 12-frame GIF preserved, description/instructions complete, mobile has no horizontal overflow, visitors excluded. Existing 485 tests and 2 export tests pass; build OK. No library or customer records modified; installed-phone sharing unverified.

## Smarty Gift
- [x] Move descriptions before the form; include all accounts/free/gift members and gift buyer/recipient revenue details. Real admin shows 23 members, 16 free, 7 paying, 0 gifts; mobile adjacent filters and no overflow checked.
- [x] Implement secure checkout, durable lifetime identity, signed webhooks and atomic 30-day claim; sandbox gifts excluded from real access/delivery and revenue.
- [x] Public gift/claim pages, ten greetings/custom note, email-only continuation and inbox/account integration implemented; visitor desktop/mobile and signed-in page checked.
- [x] Branded emails and admin-editable daily reminders with preview, run-now and delivery dedupe implemented; real Cron entry checked without sending.
- [ ] Verify a real paid gift through recipient activation, email/inbox delivery and revenue read-back (blocked: no live gift purchase performed; current requesting account has no live qualifying membership). Eligibility correctly rejects purchase; no customer data or payments changed.

- [x] Add top-right badge-style blog sharing with canonical links, header pictures and workout-style alternatives; 7 tests and build pass. Real Mastery article checked at 384/1280px, clipboard and WhatsApp/email destinations verified, captured native picture inspected. Installed-app delivery remains unverified.

- [x] Add latest-three published Smarty Workouts below the mobile homepage training carousel, matching About/Community/Coach cards; real three covers, matching 68px card styling, collection parity, links and desktop exclusion checked at 394/1280px; 3 ordering tests pass, build OK. No workouts published or modified.

- [x] Unify Smarty publishing into one announcement per action, with category/collection links, retry protection and delivery reporting; 448 tests pass and build OK. Signed-in bulk confirmation verified; 50 workouts remain hidden. Publication/delivery tested with isolated fixtures, not real customer sends.

- [x] Add admin workout filtered totals and explicit selection-scoped show/hide controls; real admin shows 50 hidden Muscle Building results and all/individual selection, member archive selects all 166 across pages. Publication announcements now follow the unified per-action rule above. No visibility changes or emails triggered during verification.

- [x] Muscle-match rule from library data, no exercise repeated across sections, Cool Down matching trained muscles, finishers ≥3 exercises at 3–4 sets; all 531 Smarty Workouts audited, 138 fixed (backup first), 0 failing; member workouts untouched; 427 tests pass.

- [x] Unify the Coach photo and visitor-sized scrolling frame across all access levels; visitor phone/desktop and real Premium photo/scroll-to-action checked, inactive presentation and Account action checked with a browser-only locked snapshot (no account changes); 39 tests pass and build OK. Live inactive account not exercised in this turn.

- [x] Add the existing About coach photo to visitor and non-Premium Coach announcements; visitor phone/desktop and real signed-in non-Premium phone checked, sign-in action checked, 39 tests pass and build OK. Premium presentation branch untouched; live Premium check unavailable with the current non-Premium session.

- [x] Standardize Reader/Save/Share with public-only canonical links and header pictures. Real signed-in shared/private/Smarty workouts checked on phone/desktop; both photo/no-photo pictures inspected, private legacy links hidden and visitor community gate checked; 24 targeted tests pass and build OK. Native payload intercepted in browser; delivery through installed social apps/native binaries remains unverified.

- [x] Standardize signed-in Coach cards, center the two-line greeting, and show a clear scroll affordance; verified signed-in phone/desktop, 13 tests and build. Current 9/10 reflects today's 5/10 check-in self-rating; the earlier 10/10 display cannot be reconstructed.

- [x] Add factual weekly readiness evidence below Check-ins/Coming Up and before Smarty Coach suggestions across Insights, inbox and Monday email; remove the Insights PDF download.

- [x] Correct User Activity reporting so opening, creating, copying, completing, scheduling, favoriting and sharing workouts always use distinct factual labels.

- [x] Upgrade Smarty Coach into an immediate, account-safe daily briefing focused on readiness, last session, today’s target, both Training Profile goals and the evidence behind the recommendation.

- [x] Add the old-style header Smarty Coach button and five-second personal recommendation window connected to profile, check-ins, history, comparisons and records; desktop/mobile active-member flow and access rules verified.

- [x] Match full Insights across app/inbox/email, including thin-line load graphs; owner-only app/inbox checked at desktop/phone and email rendered and inspected.

- [x] Match Insights and training graphs to lightweight lines in the website and email; calculations unchanged.

- [x] Add two Account email preferences in Daily Coaching; sending filters honor independent opt-outs, mandatory app notices unchanged. Signed-in save/reload verified for both combinations at 1280/384px; original owner preferences restored; 263 tests pass.

- [x] Match workout announcement content across email, app inbox and Admin previews; two realistic owner-only test emails accepted by Resend. Signed-in Admin cards and email layouts checked at 1280/384px; 262 tests pass. No fictional workouts or all-account broadcasts created.

- [x] Match both workout announcement emails to the old design and structure; retain app notices, controls and history. Desktop/phone email previews inspected; 260 tests pass. Live all-account delivery not triggered.

- [ ] Identify original latest-three Smarty Workouts and add Featured Workouts beside Recovery on desktop and below categories on mobile; verify layout, links and access.

- [x] Index the 530 visible Smarty Workout covers and public preview pages with factual, workout-specific search metadata while keeping exercise content Premium-only.

- [x] Audit and upgrade machine-readable search discovery, route inventory, sitemaps, private crawl rules, factual AI descriptions, internal intent phrases, and changed-URL IndexNow delivery without changing page layouts.
- [x] Temporarily exclude research/comparison pages with unverified statistics or rankings from indexing while preserving their appearance.
- [ ] Verify and correct unsupported claims/charts on the existing research/comparison pages before restoring indexing (blocked by source verification and the requirement to preserve visible page appearance).
- [ ] Confirm Google indexes newly discoverable public pages after deployment and recrawl (blocked by Google processing time).

- [x] Standardize visible website and message wording to one-word SmartyGym while preserving capitalization, links, and intentional SEO wording.

- [x] Use the mobile carousel images for the four matching desktop homepage sections, add Shared Workouts and Smarty Ritual, and keep About mobile-only.

- [x] Replace and visually verify four Smarty Workouts category photos on phone and desktop.

- [x] Add Smarty Workouts to mobile and desktop About without changing the desktop homepage.
- [x] Explain Smarty Workouts in How It Works and FAQ, with links and accurate access wording.

- [x] Replace the mobile About carousel card with Shared Workouts and a new photo.
- [x] Add a standalone Shared Workouts page and link below Workout of the Day in the menu.
- [x] Verify mobile/desktop navigation and shared-workout browsing without changing Community.
- [x] Compare the old SMARTYGYM startup response and mobile loading behavior with the current project.
- [x] Replace the iOS storyboard handoff and Android post-splash window with an uninterrupted black native surface through the first rendered page.
- [x] Inspect the submitted-app startup recording frame by frame and identify the white native loading view.
- [ ] Confirm the correction on an installed Android and iOS build (blocked until updated store binaries are built and installed).
- [x] Remove Micro Workout from Smarty Coach, including automatic and surprise generation paths.
- [x] Left-align the content inside workout questionnaire choice buttons without changing button layout.

- [x] Import Smarty Rituals (180)
- [x] Replace broken ritual Word/PDF export with real formatted downloads and verify single/all exports.
- [x] Challenge balance + level-consistency enforcement (doctrine/validator/prompt) — done, 179 tests pass
- [x] exercises.smarty_tags migration + backfill + pool preference — done
- [ ] Verify ritual PDF export opens in a real PDF app; Word file in Word
- [ ] Emoji rendering unverified on a real phone (test browser lacks emoji fonts)
- [ ] Installed Android app is an old binary — needs rebuild/resubmission (no store credentials)
- [x] Make WOD delivery immediate and cap manual workout generation before guaranteed fallback.
- [x] Finish and verify all 529 transferred Smarty Workouts: permanent audit, guided/visual demonstrations, missing cover, safe bulk visibility, admin controls, and member player lifecycle.
- [x] Add live Smarty Workout totals to the collection, category cards, homepage, About, How It Works and FAQ.
- [x] Move the live Smarty Workout total into the page description and show number-only category badges.
- [x] Make blocked admin publishing messages identify the exact rule, section, exercise, dose limits, equipment, and required correction without changing workout rules or saved workouts.
- [x] Pre-release audit fixes: server-side membership gate, safe account deletion, Stripe event order, no auto-admin, cron minute, no member cap, PremiumGate retry, CI workflow.
- [x] In-app Change email / Change password on Account; shared workouts readable only via safe public view
- [x] Add Shared Workouts as “Shared” before Logbook in the phone bottom menu.

- [x] Switch Smarty Coach to 100% deterministic generation (zero AI credits): copy from existing Smarty Workouts, mandatory member-chosen name step, locked labels/tags.
- [x] Standardize confirmations, information windows, announcements and temporary messages with one branded SMARTYGYM presentation; remove browser-native prompts.
- [x] Show PAR-Q warnings only when opening a finished workout to train; show creation method only to the owner, while other members see only the creator's name.
- [x] Keep shared-workout creator cards compact while showing public streaks and earned-badge indicators, including muted empty badge slots, without exposing personal completion totals.
- [x] Add a public Training Load science page and link it from Logbook Progress without changing the calculation.
- [x] Update The Smarty Method and Why Invest in SmartyGym for current features, and add visually verified branded portrait PDF downloads.
- [x] Make both public-page PDFs complete, including all charts and references, and standardize Back navigation on every non-home page.
- [x] Welcome every first-time Premium member once by email and in their inbox, with a branded guide to SMARTYGYM features.
- [x] Smarty Insights: persistent Logbook section, Monday 06:00 inbox + email report, account email switch, no PDF download
- [x] Insights compliance fixes (dedupe/retry, tip priorities, real Training Load, acceptance tests); reports stay in each member's own timezone, sent at their local Monday 06:00
- Daily user activity report (00:30 Cyprus) + Admin User activity section — done

## SEO-only background task (2026-10-19) — no visible UI changes
- [ ] 1. Prerender/SSR: full HTML for /, /blog, /blog/*, /smarty-workouts(+category/*,+/*), /exercise-library, /tools/*, /training/*; snapshots must include real lists (blog "0 articles", exercise "Searching…" fixes)
- [ ] 2. Workout pages: slug URLs /smarty-workouts/{slug} with 301 from UUID, canonical=slug; semantic h1 (same styling); non-premium info as real text in prerender; ExercisePlan + paywall + BreadcrumbList JSON-LD; ALL published workouts in sitemap.xml
- [ ] 3. Exercise library: /exercise-library/{slug} routes reusing existing detail view, URL updates on open; per-exercise title/meta/h1/alt/JSON-LD; sitemap-exercises.xml + sitemap index
- [ ] 4. Blog: BlogPosting JSON-LD per article; twitter:title/description per-page site-wide; in-text exercise/workout mentions → internal links
- [ ] 5. Entity signals: Organization+WebSite+SearchAction+MobileApplication on home; Person on /haris-falas; BreadcrumbList on category/tool/training; WebApplication on tools
- [ ] 6. HTML hygiene: img alts, sr-only h1 span, viewport fix, remove meta keywords, www→apex 301 (report if server-side only), accurate lastmod, unique titles
- [ ] 7. Brand entity: homepage title brand-first, og:site_name/application-name, Organization @id + alternateName/slogan/founder/areaServed/parentOrganization, Person @id + sameAs, AboutPage, /logo.png ≥112px, report JSON-LD for /, /about, /haris-falas
- [ ] 8. Verify: sitemap URL counts, 5 prerender samples (h1+JSON-LD), list skipped visible-UI items

## SEO-only background task (2026-10-19) — DONE
- [x] SSR loader data for blog index (46 articles in HTML) and exercise library (60 cards in HTML)
- [x] Workout slug URLs + UUID 301 + canonical + ExercisePlan/BreadcrumbList schema + sitemap slug paths (581)
- [x] Per-exercise pages /exercise-library/$slug (1,397) with HowTo/BreadcrumbList, crawlable card links, exercise sitemap
- [x] BlogPosting schema, Twitter metadata on blog/training/workouts/wod/community/shared pages
- [x] In-article internal links to exercises/workouts (invisible anchors, existing styling)
- [x] Organization/MobileApplication/Person entity work, /logo.png, brand-first homepage title, sr-only H1 (mobile+desktop)
- [x] Keywords meta removed everywhere, viewport zoom restriction removed, sitemap-index.xml + robots.txt
- [x] 460 tests pass, types clean, build OK
- Skipped (would change visuals or need input): build-time prerender (SSR already serves full HTML; prerendering data pages risks stale content), Haris LinkedIn/athletestests sameAs links (URLs not provided), foundingDate (not verified), www→apex 301 (hosting-level, verify at domain host)

## Desktop Coach and persistent filters
- [x] Inset desktop Coach close control by an additional 24px; category and Blog filters stay below the 68px desktop header at scroll positions 900 and 1400. Bodyweight and Oldest first selections verified in the live app; screenshots inspected, 568 tests passed and preview build OK. Mobile classes unchanged.

## Light appearance defaults and desktop homepage contrast
- [x] Make desktop homepage section labels and backdrop words readable in light mode, without changing mobile styling; desktop screenshots inspected.
- [x] Default both devices to light and preserve saved choices; fresh mobile/desktop defaults and saved dark mode verified in browser, 571 tests passed and preview build OK.
- [x] Consistency sweep: root document now also starts light before scripts; Home/About/Smarty Workouts navigation and both avatar-menu theme switches verified on mobile/desktop. Shared provider, storage, initializer, desktop heading groups and print appearance read; native splash remains unchanged.
- [x] Corrected desktop heading overlap: all six backdrop words now sit above labels with a measured 16px gap. Desktop Coach and every card follow light mode; light/dark colors checked and final screenshots inspected. 571 tests passed; final card correction retested and build OK. Mobile CSS unchanged.

## Combined muscle selection
- [x] Add up to two independently refined muscle groups with balanced normal-volume sessions and unchanged safety/equipment/priority rules.
- [x] All 648 tests pass, preview build OK; signed-in Chest + Back and Chest + Biceps created/named, exact focus and prescriptions read back through admin preview. Phone/desktop refined selection inspected. Two new test workouts saved; no existing workouts, logs or health answers changed. Member view stopped at the existing health waiver, which was not accepted on behalf of the member. Insufficient-equipment live refusal was blocked by the existing daily generation cap; unit capacity checks pass. Normal grouped/alternating Reps & Sets only, not paired supersets. Generation-cap removal remains outside this request; publish required.

## Optional pictures and efficient bulk workout documents
- [x] Add picture choice to individual/selected/all Word and PDF controls; compress images and prepare/release one workout at a time without the old text-size cutoff.
- [x] Actual signed-in phone-sized browser downloaded all 583 workouts in Word/PDF both with and without pictures, plus individual photo PDF; no browser errors. Both Word files have identical text and 583 headings; photo Word has 584 embedded images, 16.9 MB; PDF 23 MB. All 652 tests pass, preview build OK. Full photo collections take about four minutes here; physical phone delivery unverified, publish required. No records changed.

## Blog article announcements from Admin (2027-01-01)
- [x] Weekly article job ignores articles created in Admin; Sunday article email covers only automatic articles
- [x] Separate email and app notification options in the article editor and for selected articles, one combined message, no repeats
- [x] Tests, build and a check in the running Admin
- Checked: 785 tests, build OK, review clean; Admin Blog options opened and cancelled on phone and desktop. No real announcement was sent.

## Strength training methods article and article standard (2027-01-01)
- [x] Article written from the eight verified publications, saved and visible at /blog/strength-training-methods-what-actually-works with cover, search details, FAQ and citation data
- [x] Article page shows tables on phones; cited publications added to article structured data
- [x] Same standard for weekly, on-demand and Admin AI articles, with PubMed-verified sources only
- [x] Site published; app notification (38 accounts) and email (38 accepted) sent for the article from Admin, Blog

## All blog articles to the article standard (2027-01-01)
- [x] All 65 articles have H2/H3 sections, coaching perspective, comparison table, conclusion, linked publications and complete search details. 64 previous versions kept in safety copies; the existing strength article already met the standard.
- [x] All 65 article addresses accepted by IndexNow. Live sitemap contains all 65 with updated dates; Google sitemap resubmission accepted, prior status showed zero errors/warnings. Established leg-extension article is indexed; the new strength article remains unknown to Google. Indexing/rankings are Google's decision, not guaranteed.
- [x] Every article opened on desktop; three also checked on mobile with screenshots, no horizontal page overflow, reference sections, tables, canonicals, descriptions, cover sharing metadata and BlogPosting schema. 799 tests passed before the final no-source safeguards; final checks below.
- [x] Future articles: weekly and AI drafts refuse deficient final attempts or unavailable research. Manual visible saves and Show actions now verify only included PubMed publications, without forced structure or research; hidden drafts remain editable and Upgrade to article standard is available. Search optimisation scans past 400 articles in bounded pages.
- [x] Final safeguard suite: 799 tests pass, compilation OK. Actual mobile Admin rejected an incomplete visible article without saving or announcing it. Existing articles are live through stored content; future publishing safeguards need the next site publish.

## Targeted blog refinements (2027-01-01)
- [x] Converted 50 unnecessary tables to lists with every cell and link preserved; 15 genuine comparison articles unchanged. All 65 SEO/title/URL/picture/date fields match the before-check fingerprint.
- [x] Manual Save and Show no longer force structure or research; included PubMed links are still verified. Handler tests confirm SEO and IndexNow still run, announcements unchanged.
- [x] Future AI tables explicitly optional for central comparison topics only. 803 tests pass, compilation OK, review clean; desktop/mobile article and Admin checks pass. Sitemap still contains 65 articles. Changed public URLs queued for search updates. Publish required for new manual/AI rules.
