import { getCoachAllowance } from "@/lib/coach-allowance.functions";
import { coachAllowanceText } from "@/lib/coach-allowance";
import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { LegalLayout } from "@/components/LegalLayout";
import { useFreeAccessMode } from "@/hooks/useFreeAccessMode";

export const Route = createFileRoute("/terms")({
  staleTime: 0,
  loader: async () => {
    const allowance = await getCoachAllowance();
    try {
      const { getFreeAccessMode } = await import("@/lib/free-access.functions");
      return { ...await getFreeAccessMode(), ...allowance };
    } catch {
      return { freeAccessMode: false, ...allowance };
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: "Terms & Conditions | SmartyGym" },
      {
        name: "description",
        content:
          "Terms and conditions for using SmartyGym, a personalised online training service.",
      },
      { property: "og:title", content: "Terms & Conditions — SmartyGym" },
      {
        property: "og:description",
        content: "Legal terms for using the SmartyGym personalised training service.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://smartygym.com/terms" },
    ],
    links: [{ rel: "canonical", href: "https://smartygym.com/terms" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({"@context": "https://schema.org","@graph": [{"@type": "WebPage","@id": "https://smartygym.com/terms#webpage","url": "https://smartygym.com/terms","name": "Terms of Service","inLanguage": "en","isPartOf": {"@id": "https://smartygym.com/#website"},"publisher": {"@id": "https://smartygym.com/#organization"}},{"@type": "BreadcrumbList","itemListElement": [{"@type": "ListItem","position": 1,"name": "Home","item": "https://smartygym.com/"},{"@type": "ListItem","position": 2,"name": "Terms of Service","item": "https://smartygym.com/terms"}]}]}),
      },
    ],
  }),
  component: Terms,
});

function Terms() {
  const { dailyGenerationLimit } = Route.useLoaderData();
  const { freeAccessMode } = useFreeAccessMode();
  return (
    <LegalLayout title="Terms & Conditions" icon={<FileText className="h-5 w-5" />}>
      <p>
        Welcome to <strong>SmartyGym</strong> (smartygym.com). By accessing or using our
        personalized training service, you agree to comply with and be bound by the
        following Terms &amp; Conditions. Please read them carefully before using SmartyGym.
      </p>

      <h2>1. Acceptance of Terms</h2>
      <p>
        By accessing or using SmartyGym, you confirm that you have read, understood, and agree
        to these Terms &amp; Conditions. If you do not agree, please do not use our website or app.
      </p>

      <h2>2. Eligibility</h2>
      <p>
        You must be at least 18 years old to use SmartyGym. Users between 13 and 18 may only
        use SmartyGym with the supervision and explicit consent of a parent or legal guardian.
      </p>

      <h2>3. What SmartyGym Is</h2>
      <p>
        SmartyGym is an online gym that creates personalized training sessions.
        Specifically, SmartyGym provides:
      </p>
      <ul>
        <li>Up to two personalized workouts per day, tailored to your goals, equipment, and fitness level.</li>
        <li>A searchable exercise library with instructions and technique guidance.</li>
        <li>Training tools to help you plan and track your sessions.</li>
        <li>A workout logbook to record your sets, reps, weights, and progress over time.</li>
        <li>Access to your workout history from your account at any time.</li>
      </ul>
      <p>
        SmartyGym is intended for <strong>personal educational and fitness purposes only</strong>{" "}
        and is <strong>not a substitute for medical or professional training advice</strong>,
        diagnosis, or treatment.
      </p>

      <h2>4. Account Registration</h2>
      <ul>
        <li>You must provide accurate, complete, and up-to-date information when creating your account.</li>
        <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
        <li>You agree not to share your account with others.</li>
        <li>You are responsible for all activity that occurs under your account.</li>
      </ul>

      {freeAccessMode ? (
        <>
          <h2>5. Access to the Service</h2>
          <ul>
            <li>
              All SmartyGym features — daily workouts, the full exercise library, the training
              tools and your logbook — are available to every registered user at no cost.
            </li>
            <li>
              We do not charge for access and we do not collect card details. You may stop using
              the service and delete your account at any time.
            </li>
          </ul>
        </>
      ) : (
        <>
          <h2>5. Membership &amp; Pricing</h2>
          <ul>
            <li>
              SmartyGym offers three paid memberships with identical access: Monthly at{" "}
              <strong>€6.99 per month</strong>, Annual at <strong>€49.99 per year</strong> and
              Lifetime at <strong>€119.99, paid once</strong>. Each one gives you access to {coachAllowanceText(dailyGenerationLimit)}, unlimited Build It Yourself sessions, the Workout of the Day, the full exercise
              library, our training tools, and your workout logbook.
            </li>
            <li>
              Your membership renews automatically until you cancel: every month on the Monthly
              membership, every year on the Annual membership. You can cancel at any
              time from your account settings; access continues until the end of the current billing
              period.
            </li>
            <li>
              The Lifetime membership is a single payment with no renewals. It includes everything
              in SmartyGym, together with all future workouts, features and updates, for as long
              as the SmartyGym service is operated. It is personal to your account and cannot be
              transferred or shared. If you buy Lifetime while a Monthly or Annual membership is
              running, that membership stops and is not charged again.
            </li>
            <li>
              Members who joined at an earlier price keep that price for as long as their
              membership continues without interruption.
            </li>
            <li>Prices may change with prior notice. Continued use after a price change constitutes acceptance of the new price.</li>
          </ul>
        </>
      )}

      <h2>6. Availability</h2>
      <ul>
        <li>
          The service is provided &quot;as is&quot; and we may change, improve, or discontinue
          individual features at any time, provided this does not materially reduce the value of
          {freeAccessMode ? " the service" : " your paid membership"} without notice.
        </li>
        <li>Your statutory consumer rights under EU and national law remain unaffected.</li>
      </ul>

      <h2>7. Health &amp; Safety Requirements</h2>
      <ul>
        <li>
          <strong>Truthful disclosure:</strong> You must provide accurate answers about your
          fitness level, injuries, medical conditions, and any physical limitations. Inaccurate
          answers may lead to an unsafe workout.
        </li>
        <li>
          <strong>Medical consultation:</strong> Always consult a qualified medical or training
          professional before starting any new exercise program, especially if you have
          pre-existing conditions, are pregnant, or have any concerns about your ability to
          exercise safely.
        </li>
        <li>
          <strong>Stop and seek help:</strong> If you experience pain, dizziness, or any concerning
          symptoms during a workout, stop immediately and seek medical care.
        </li>
        <li>
          Workouts are designed for general fitness purposes and are not a medical diagnosis,
          physical therapy, or treatment.
        </li>
        <li>
          <strong>Assumption of risk:</strong> Participation is entirely at your own risk. See our
          Disclaimer page for the complete release of liability.
        </li>
      </ul>

      <h2>8. Personalized Workout Content</h2>
      <ul>
        <li>
          Workouts are personalized based on your profile,
          preferences, and equipment availability.
        </li>
        <li>
          Workout content may contain errors, omissions, or inappropriate suggestions. You are
          responsible for reviewing every workout before performing it and for stopping if
          anything looks unsafe or incompatible with your fitness level.
        </li>
        <li>
          Estimated calorie burn or intensity values shown in workouts are approximations and may
          differ from actual values.
        </li>
      </ul>

      <h2>9. Third-Party Services</h2>
      <ul>
        <li><strong>Hosting &amp; infrastructure providers:</strong> Host the database, authentication{freeAccessMode ? "" : ", and payment processing"}.</li>
        <li><strong>Workout service provider(s):</strong> Used to create your personalized workouts.</li>
        {freeAccessMode ? null : (
          <li><strong>Payment processor:</strong> Used to securely process your membership payments (monthly, annual or one-time Lifetime).</li>
        )}
      </ul>

      <h2>10. Acceptable Use</h2>
      <p>You agree NOT to:</p>
      <ul>
        <li>Reverse engineer, decompile, or attempt to extract the source code of SmartyGym.</li>
        <li>Use SmartyGym for any unlawful, harmful, or fraudulent purpose.</li>
        <li>Upload malicious content or attempt to interfere with the service.</li>
        <li>Resell, sublicense, or share access to your account or generated workouts.</li>
        <li>Use SmartyGym to provide medical or training advice to other people.</li>
      </ul>

      <h2>11. Intellectual Property</h2>
      <p>
        All content, branding, methodology, source code, and copy in SmartyGym are the
        intellectual property of <strong>SmartyGym</strong> and are protected by copyright,
        trademark, and other intellectual property laws. You receive a limited, personal,
        non-transferable, non-exclusive license to use SmartyGym for personal, non-commercial
        purposes only.
      </p>

      <h2>12. Account Deletion &amp; Cancellation</h2>
      <ul>
        <li>You can {freeAccessMode ? "" : "cancel your membership and "}delete your account at any time from your profile settings.</li>
        <li>Before deletion, you can download a copy of your account data.</li>
        <li>
          Account deletion permanently removes your profile, preferences, generated workouts, and
          logbook history, except where short operational backup windows or legal obligations apply.
        </li>
        <li>Some records (e.g. transaction history) may be retained where required by tax or legal obligations.</li>
      </ul>

      <h2>13. Limitation of Liability</h2>
      <p>
        To the fullest extent permitted by law, SmartyGym shall not be liable for any
        indirect, incidental, consequential, special, punitive, or exemplary damages arising from
        your use of SmartyGym, including but not limited to injury, loss of data, lost
        profits, or business interruption. Nothing in these Terms excludes liability that cannot be
        excluded under applicable consumer protection law.
      </p>

      <h2>14. Changes to These Terms</h2>
      <p>
        We may update these Terms from time to time. We will notify users of material changes via
        the app or email. Continued use of SmartyGym after changes take effect constitutes
        acceptance of the updated Terms.
      </p>

      <h2>15. Governing Law &amp; Jurisdiction</h2>
      <p>
        These Terms are governed by applicable law and EU regulations. Any disputes shall be
        subject to the jurisdiction of the competent courts, while preserving any mandatory
        consumer protection rights you have in your country of residence.
      </p>

      <h2>16. Contact</h2>
      <p>
        For questions about these Terms, contact <strong>SmartyGym</strong> at{" "}
        <a href="mailto:smartygym@outlook.com">smartygym@outlook.com</a>.
      </p>
    </LegalLayout>
  );
}
