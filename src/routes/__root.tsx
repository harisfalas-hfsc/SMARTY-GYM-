import type { ErrorComponentProps } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  redirect,
} from "@tanstack/react-router";
import { resolveLegacyPath } from "../lib/seo/legacy-redirects";
import { useEffect, type ReactNode } from "react";
import { startBrandHighlights, startFounderLinks } from "../lib/brand-highlight";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Navigation } from "../components/Navigation";
import { SiteFooter } from "../components/SiteFooter";
import { Toaster } from "../components/ui/sonner";
import { PasswordChangeGate } from "../components/PasswordChangeGate";
import { DeviceTimezoneSync } from "../components/DeviceTimezoneSync";
import { SisterAppsPopup } from "../components/growth/SisterAppsPopup";
import { MobileAppPopup } from "../components/growth/MobileAppPopup";
import { SmartyGiftPopup } from '../components/growth/SmartyGiftPopup';
import { CheckinModalManager } from "@/components/checkins/CheckinModalManager";
import { BottomNav } from "../components/BottomNav";
import { UpdatePrompt } from "../components/UpdatePrompt";
import { TrafficTracker } from "../components/TrafficTracker";
import { isRecoverablePageImportError } from "../lib/recoverable-page-error";
import { ThemeProvider, THEME_INIT_SCRIPT } from "../lib/theme";
import { MEMBERSHIP_OFFERS } from "../lib/seo/membership-schema";
import { ReferralCapture } from "../components/partners/ReferralCapture";


const SITE_URL = "https://smartygym.com";
const OG_IMAGE = "https://smartygym.com/og-social.jpg";

const SITE_DESCRIPTION =
  "SmartyGym combines coach-designed Smarty Workouts and Workout of the Day with daily Smarty Coach guidance, custom strength and muscle-building workouts, and a training Logbook. Founded by sports scientist Haris Falas (CSCS), available on Web, iOS and Android.";

const NATIVE_WRAPPER_INIT_SCRIPT = `(function(){try{var q=new URLSearchParams(location.search);var marked=q.get('nativeApp')==='true'||q.get('forceHideBadge')==='true';var ua=navigator.userAgent||'';var android=/Android/i.test(ua);var androidWebView=android&&(ua.indexOf('; wv)')>=0||ua.indexOf(';wv)')>=0||(ua.indexOf('Version/')>=0&&ua.indexOf('Chrome/')>=0));var iosWebView=/(iPhone|iPad|iPod)/i.test(ua)&&/AppleWebKit/i.test(ua)&&!/Safari/i.test(ua);var native=!!window.Capacitor||marked||androidWebView||iosWebView;if(!native)return;var r=document.documentElement;r.classList.add('native-shell');r.style.backgroundColor='#000';var hide=function(){try{var p=window.Capacitor&&window.Capacitor.Plugins;if(!p)return;var legacy=p.StatusBar;if(legacy&&typeof legacy.setOverlaysWebView==='function'){Promise.resolve(legacy.setOverlaysWebView({overlay:true})).catch(function(){});}var bars=p.SystemBars||legacy;if(bars&&typeof bars.hide==='function'){Promise.resolve(bars.hide({bar:'StatusBar'})).catch(function(){});}}catch(e){}};hide();document.addEventListener('deviceready',hide,{once:true});window.addEventListener('load',hide,{once:true});}catch(e){}})();`;

// Native WebViews get the same dark first frame as the previous site. This is
// independent of React and removes itself on load or after four seconds, so it
// can never trap the website behind a permanent logo screen.
const NATIVE_FIRST_FRAME_SCRIPT = `(function(){if(!document.documentElement.classList.contains('native-shell'))return;document.documentElement.classList.add('native-first-frame');setTimeout(function(){document.documentElement.classList.remove('native-first-frame')},8000)})();`;

// No pinch/double-tap zoom on touch devices (mobile view and native apps).
// The viewport meta covers Android/WebViews; iOS Safari ignores user-scalable,
// so gestures are blocked in JS as a fallback. Desktop pointers are untouched.
const NO_ZOOM_INIT_SCRIPT = `(function(){try{if(!window.matchMedia('(pointer: coarse)').matches)return;var stop=function(e){e.preventDefault();};document.addEventListener('gesturestart',stop,{passive:false});document.addEventListener('gesturechange',stop,{passive:false});document.addEventListener('gestureend',stop,{passive:false});document.addEventListener('touchmove',function(e){if(e.touches.length>1)stop(e);},{passive:false});document.addEventListener('wheel',function(e){if(e.ctrlKey)stop(e);},{passive:false});}catch(e){}})();`;


const JSONLD_GRAPH = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "SmartyGym",
      alternateName: ["Smarty Gym", "TheSmartyGym", "SmartyGym App", "smartygym.com"],
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      image: OG_IMAGE,
      slogan: "Your Gym Re-imagined. Anywhere, Anytime.",
      areaServed: "Worldwide",
      parentOrganization: { "@type": "Organization", name: "Smarty Wellness" },
      description:
        "SmartyGym creates personalized workouts through Smarty Coach, built on the coaching expertise of sports scientist Haris Falas.",
      disambiguatingDescription:
        "SmartyGym (one word, with a y) is the online gym at smartygym.com founded by sports scientist Haris Falas, with 100% human-designed workout programming and no AI-generated workouts. It is a separate company and product from the SmartGym workout-tracking app.",
      email: "smartygym@outlook.com",
      knowsAbout: [
        "Strength training",
        "Hypertrophy training",
        "Conditioning",
        "Workout programming",
        "Periodization",
        "Progressive overload",
        "Exercise selection",
        "Mobility and warm-up",
        "Bodyweight training",
        "Kettlebell training",
        "Dumbbell training",
        "Injury-aware training",
        "Sports science",
        "personalized workout generation",
        "Personalized fitness coaching",
        "Human-designed workout programming",
        "Sports-science-based online training",
      ],
      founder: {
        "@type": "Person",
        "@id": `${SITE_URL}/haris-falas#person`,
        name: "Haris Falas",
        alternateName: ["Coach Haris", "Coach Haris Falas", "Haris Falas CSCS", "Haris Falas Sports Scientist"],
        jobTitle: "Sports Scientist & Strength and Conditioning Coach",
        url: `${SITE_URL}/haris-falas`,
        worksFor: { "@id": `${SITE_URL}/#organization` },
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
        ],
        sameAs: ["https://www.instagram.com/thesmartygym", "https://hfsc.eu/"],
      },

      sameAs: [
        "https://www.instagram.com/thesmartygym",
        "https://www.facebook.com/share/1BmxFbTsRz/",
        "https://www.tiktok.com/@thesmartygym",
        "https://youtube.com/@thesmartygym",
        "https://apps.apple.com/cy/app/smarty-gym/id6776675309",
        "https://play.google.com/store/apps/details?id=com.smartygym.webview",
      ],
      contactPoint: [
        {
          "@type": "ContactPoint",
          email: "smartygym@outlook.com",
          contactType: "customer support",
          availableLanguage: ["English"],
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "SmartyGym",
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "MobileApplication",
      "@id": `${SITE_URL}/#ios-app`,
      name: "SmartyGym",
      operatingSystem: "iOS",
      applicationCategory: "HealthApplication",
      downloadUrl: "https://apps.apple.com/cy/app/smarty-gym/id6776675309",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "MobileApplication",
      "@id": `${SITE_URL}/#android-app`,
      name: "SmartyGym",
      operatingSystem: "Android",
      applicationCategory: "HealthApplication",
      downloadUrl: "https://play.google.com/store/apps/details?id=com.smartygym.webview",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": ["SoftwareApplication", "WebApplication"],
      "@id": `${SITE_URL}/#software`,
      name: "SmartyGym",
      applicationCategory: "HealthApplication",
      applicationSubCategory: "Coach-designed workouts, custom workout creation and training logbook",
      operatingSystem: "Web, iOS, Android",
      browserRequirements: "Requires a modern web browser with JavaScript enabled",
      url: SITE_URL,
      image: OG_IMAGE,
      publisher: { "@id": `${SITE_URL}/#organization` },
      description: SITE_DESCRIPTION,
      disambiguatingDescription:
        "SmartyGym, spelled with a y and also written Smarty Gym, is the fitness platform founded by Haris Falas at smartygym.com, available on Web, iOS and Android. It is distinct from the separate SmartGym workout-tracking product.",
      offers: MEMBERSHIP_OFFERS,
      installUrl: [
        "https://apps.apple.com/cy/app/smarty-gym/id6776675309",
        "https://play.google.com/store/apps/details?id=com.smartygym.webview",
      ],
      sameAs: [
        "https://apps.apple.com/cy/app/smarty-gym/id6776675309",
        "https://play.google.com/store/apps/details?id=com.smartygym.webview",
      ],
      author: { "@id": `${SITE_URL}/haris-falas#person` },
      featureList: [
        "Personalized workout generator built on your training profile",
        "Coach-designed Smarty Workouts, including Strength and Muscle Building",
        "Daily Smarty Coach guidance following fixed coaching rules, not AI-generated advice",
        "Create Your Own Workout: Smarty Coach or member-selected Build It Yourself exercises",
        "Custom strength and hypertrophy sessions with chosen exercises, sets, reps or time",
        "Workout of the Day in bodyweight and equipment variants",
        "Exercise library with 1,300+ demonstrated movements",
        "Equipment-aware exercise filtering",
        "Injury and limitation aware programming",
        "Beginner, intermediate and advanced difficulty ladder",
        "Interactive workout player with rest timers",
        "Training logbook and calendar scheduling",
        "Set-by-set logging of reps, weight, time or rounds",
        "Smarty Rituals and Smarty Check-ins",
        "Progress tracking and workout feedback loop",
        "Workout timer, rounds tracker and 1RM calculator",
      ],
    },
  ],
};


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const recoverableImport = isRecoverablePageImportError(error);
  if (!recoverableImport) console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  if (recoverableImport) {
    return (
      <div className="min-h-screen bg-background">
        <UpdatePrompt forceVisible />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

// Sister-app announcement is back: shows after 20 seconds on desktop and mobile.
// Smarty Diet announcement disabled (kept for possible re-enable, like the Gift popup)
const SHOW_SISTER_APPS_POPUP = false;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Invisible SEO preservation: addresses published by the previous
  // smartygym.com static site (the old ".html" pages) are answered with a
  // permanent redirect so their search ranking transfers to this app. Handled
  // at the root so legacy paths win over same-shaped app routes such as
  // /workout/<id>. Nothing else about the request changes.
  beforeLoad: ({ location }) => {
    if (!location.pathname.toLowerCase().includes(".html")) return undefined;
    const target = resolveLegacyPath(location.pathname);
    if (target && target !== location.pathname) {
      throw redirect({ href: target, statusCode: 301 });
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      {
        title:
          "SmartyGym — Personalized Workouts with Smarty Coach",
      },
      { name: "description", content: SITE_DESCRIPTION },
      { name: "author", content: "SmartyGym" },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { name: "googlebot", content: "index, follow, max-image-preview:large, max-snippet:-1" },
      { name: "application-name", content: "SmartyGym" },
      { name: "apple-mobile-web-app-title", content: "SmartyGym" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "theme-color", content: "#000000" },
      { name: "color-scheme", content: "light dark" },

      { property: "og:site_name", content: "SmartyGym" },
      { property: "og:locale", content: "en_US" },
      { property: "og:type", content: "website" },
      {
        property: "og:title",
        content:
          "SmartyGym — Personalized Workouts with Smarty Coach",
      },
      { property: "og:description", content: SITE_DESCRIPTION },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@smartygym" },
      {
        name: "twitter:title",
        content:
          "SmartyGym — Personalized Workouts with Smarty Coach",
      },
      { name: "twitter:description", content: SITE_DESCRIPTION },
      { property: "og:url", content: "https://smartygym.com/" },

    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "alternate", type: "text/plain", href: "/llms.txt", title: "LLM site summary" },
      { rel: "alternate", type: "text/plain", href: "/llms-full.txt", title: "LLM full site text" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(JSONLD_GRAPH),
      },
      {
        async: true,
        src: "https://www.googletagmanager.com/gtag/js?id=G-P5GKLY51WY",
      },
      {
        children:
          "window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', 'G-P5GKLY51WY');",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className="dark"
      style={{ colorScheme: "dark" }}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: NATIVE_WRAPPER_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: NATIVE_FIRST_FRAME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: NO_ZOOM_INIT_SCRIPT }} />
        <style>{`html,body{margin:0;min-height:100%;background:var(--background,#000)}html.native-shell,html.native-shell body,html.native-first-frame,html.native-first-frame body{background:#000}html.native-first-frame body::before{content:"";position:fixed;inset:0;z-index:2147483000;background-color:#000;background-image:url('/icon-512.png');background-position:center 42%;background-size:104px 104px;background-repeat:no-repeat;pointer-events:none}html.native-first-frame body::after{content:"";position:fixed;left:50%;top:58%;width:28px;height:28px;margin:-14px 0 0 -14px;z-index:2147483001;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;animation:smarty-spin .8s linear infinite;pointer-events:none}@keyframes smarty-spin{to{transform:rotate(360deg)}}`}</style>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Highlight brand names ("Smarty Gym", "Haris Falas") everywhere rendered.
  useEffect(() => {
    return startBrandHighlights();
  }, [pathname]);
  const rootRouter = useRouter();
  useEffect(() => startFounderLinks((to) => void rootRouter.navigate({ to })), [rootRouter]);

  // Native-style slide-in of the new screen on each page change (CSS limits it to phones).
  useEffect(
    () =>
      rootRouter.subscribe("onResolved", (e) => {
        if (!e.pathChanged) return;
        const main = document.querySelector("main");
        if (!main) return;
        main.classList.remove("sg-page-enter");
        void main.offsetWidth;
        main.classList.add("sg-page-enter");
        // Drop the class afterwards so no lingering transform affects fixed/sticky children.
        main.addEventListener("animationend", () => main.classList.remove("sg-page-enter"), { once: true });
      }),
    [rootRouter],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <div className="flex min-h-screen flex-col bg-background">
          <Navigation />
          <main>
            <Outlet />
          </main>
          <SiteFooter />
          <Toaster />
          <PasswordChangeGate />
          <DeviceTimezoneSync />
          <ReferralCapture />
          {SHOW_SISTER_APPS_POPUP && <SisterAppsPopup />}
          <MobileAppPopup />
          <SmartyGiftPopup />
          <CheckinModalManager />
          <BottomNav />
          <UpdatePrompt />
          <TrafficTracker />
        </div>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

