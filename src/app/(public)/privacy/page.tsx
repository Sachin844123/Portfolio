import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-parts";
import { publicContent } from "@/lib/repository";
export const metadata: Metadata = {
  title: "Privacy",
  alternates: { canonical: "/privacy" },
};
export default async function PrivacyPage() {
  const profile = (await publicContent()).profile[0];
  return (
    <main id="main" className="shell detail-page">
      <PageHero title="Privacy" back="/" label="Home" />
      <div className="detail-body">
        {process.env.GROQ_API_KEY && (
          <section>
            <h2>Portfolio chat</h2>
            <p>
              When you send a question, Groq receives it with up to three recent
              exchanges and public portfolio or résumé excerpts to generate an
              answer. The portfolio keeps the conversation in this browser tab
              until you reload or leave the public site. Firebase stores
              rate-limit counters for chat requests.
            </p>
          </section>
        )}
        <section>
          <h2>Contact inquiries</h2>
          <p>
            The contact form sends your name, email, organization if supplied,
            and message to a private Firebase inbox. The site owner uses these
            details to respond to your inquiry. You can request deletion
            {profile?.email ? (
              <>
                {" "}
                by emailing{" "}
                <a className="inline-link" href={`mailto:${profile.email}`}>
                  {profile.email}
                </a>
              </>
            ) : (
              ""
            )}
            .
          </p>
        </section>
        <section>
          <h2>Site preferences</h2>
          <p>
            Your theme preference is stored in your browser. Administrator
            sign-in uses a private session cookie. Abuse prevention uses
            short-window request counts and keyed identifiers.
          </p>
        </section>
        <section>
          <h2>Usage measurement</h2>
          <p>
            When enabled, site analytics store aggregate daily counts. They do
            not store browser fingerprints, precise locations, or raw IP
            addresses. External links and embedded media are subject to their
            providers’ privacy practices.
          </p>
        </section>
      </div>
    </main>
  );
}
