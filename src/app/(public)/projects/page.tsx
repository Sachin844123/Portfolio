import type { Metadata } from "next";
import { publicContent } from "@/lib/repository";
import { ProjectArchive } from "@/components/public/archive";
import { PageHero } from "@/components/public/page-parts";
import { Metric } from "@/components/public/metric";

export const metadata: Metadata = {
  title: "Security projects",
  alternates: { canonical: "/projects" },
};
export default async function ProjectsPage() {
  const data = await publicContent();
  return (
    <main id="main" className="shell archive-page">
      <Metric enabled={data.settings[0]?.analyticsEnabled} />
      <PageHero
        title="Security projects"
        description="Case studies in incident response, vulnerability assessment, and fraud detection."
      />
      <ProjectArchive projects={data.projects} />
    </main>
  );
}
