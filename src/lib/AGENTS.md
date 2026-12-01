- blog-admin.functions.ts reuses the weekly generator's link validator, read-time and cover storage; AI drafts return unsaved — why: manual and AI articles match and nothing publishes without Save.
- Workout, Blog and Ritual PDFs share nativePdfDocument with white-paper tokens, Unicode text pagination, hyperlinks and embedded photos; Word uses explicit text colors — why: readable records independent of the app theme, without screenshot overlap.
- Download loading uses export-timing progress watchdogs rather than total batch deadlines — why: stalled reads stop but healthy large selections keep progressing.

- Workout document downloads stream one workout at a time with per-workout compressed JPEG/object-URL cleanup and optional pictures; no aggregate HTML-size cutoff — why: large exports do not retain the entire photo library in browser memory.
- Bulk workout HTML offers linked animations (permanent smartygym.com /api/public/exercise-media links, nothing embedded) beside embedded offline files — why: the whole library downloads at once without exhausting browser memory.
