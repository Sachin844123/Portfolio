import type { Metadata } from "next";
import { headers } from "next/headers";
import { Hero, HomeSections } from "@/components/public/portfolio";
import { Metric } from "@/components/public/metric";
import { Swarm } from "@/features/swarm/swarm";
import { firebaseConfigured } from "@/lib/firebase";
import { publicContent } from "@/lib/repository";

export async function generateMetadata(): Promise<Metadata> {
  const settings = (await publicContent()).settings[0];
  return {
    title: {
      absolute: settings?.metaTitle ?? "Sachin Singh | Cybersecurity Portfolio",
    },
    description: settings?.metaDescription,
    alternates: { canonical: "/" },
    openGraph: {
      title: settings?.metaTitle,
      description: settings?.metaDescription,
      type: "profile",
      images: ["/images/social-card.svg"],
    },
  };
}
export default async function Home() {
  const data = await publicContent();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const profile = data.profile[0];
  const person = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile?.title ?? "Sachin Singh",
    jobTitle: "Cybersecurity Practitioner",
    sameAs: data.socialLinks.map((link) => link.profileUrl).filter(Boolean),
  }).replace(/</g, "\\u003c");
  return (
    <main id="main">
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: person }}
      />
      <Metric enabled={data.settings[0]?.analyticsEnabled} />
      <Hero
        profile={profile}
        social={data.socialLinks}
        resume={Boolean(data.resume[0]?.pdfUrl)}
      />
      <HomeSections data={data} contactEnabled={firebaseConfigured()} />
      <Swarm analytics={data.settings[0]?.analyticsEnabled} />
    </main>
  );
}
