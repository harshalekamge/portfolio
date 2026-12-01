import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveals from "@/components/Reveals";
import PageIntro from "@/components/PageIntro";
import ProjectIndex from "@/components/ProjectIndex";
import { projects, site } from "@/content/site";

const description = `Every project by ${site.name}: live client websites, web apps, Spring Boot platforms, internal government tools, a YOLO computer-vision assistant and machine-learning collaborations, with screenshots, live links and code.`;

export const metadata: Metadata = {
  title: "Projects",
  description,
  alternates: { canonical: "/projects" },
  openGraph: { url: "/projects", title: `Projects — ${site.name}`, description },
  twitter: { title: `Projects — ${site.name}`, description },
};

export default function ProjectsPage() {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="subpage">
        <PageIntro
          num="01"
          label="Projects"
          title="All projects"
          lead="Live websites and apps, back-ends, research and projects built with classmates and friends. Open any row for screenshots on desktop and mobile, the live site and the code."
          stats={[
            { n: projects.filter((p) => p.group === "featured").length, label: "Websites & apps" },
            { n: projects.filter((p) => p.group === "engineering").length, label: "Engineering & research" },
            { n: projects.filter((p) => p.group === "collab").length, label: "Collaborations" },
          ]}
          links={[
            { href: "/#work", label: "Featured work" },
            { href: "/skills", label: "Browse by skill" },
          ]}
        />
        <ProjectIndex />
      </main>
      <Footer num="02" />
      <Reveals />
    </>
  );
}
