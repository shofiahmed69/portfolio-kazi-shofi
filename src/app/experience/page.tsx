import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackgroundCanvas from "@/components/BackgroundCanvas";
import CustomCursor from "@/components/CustomCursor";
import ExperienceSection from "@/components/ExperienceSection";
import SkillsSection from "@/components/SkillsSection";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_CONFIG } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Professional Experience & Skills | Kazi Shofi Ahmed",
  description:
    "Detailed engineering roles and technical competencies of Kazi Shofi Ahmed: Full-Stack Developer at ScholarPass (US, Feb–Nov 2026), proficient in NestJS, Next.js, Flutter, and PostgreSQL.",
  alternates: {
    canonical: `${SITE_CONFIG.url}/experience`,
  },
};

export default function ExperiencePage() {
  const expSchema = {
    "@context": "https://schema.org",
    "@type": "ItemPage",
    url: `${SITE_CONFIG.url}/experience`,
    name: "Professional Experience of Kazi Shofi Ahmed",
    mainEntity: {
      "@type": "Person",
      "@id": `${SITE_CONFIG.url}/#person`,
      name: SITE_CONFIG.name,
      jobTitle: [
        "Full-Stack Software Engineer",
      ],
      worksFor: [
        {
          "@type": "Organization",
          name: "ScholarPass",
          url: "https://scholarpass.org",
          sameAs: "https://scholarpass.org",
        },
      ],
    },
  };

  return (
    <main className="relative min-h-screen bg-[#050505] text-neutral-100 overflow-x-hidden pt-20">
      <JsonLd data={expSchema} />
      <CustomCursor />
      <BackgroundCanvas />
      <Navbar />
      <ExperienceSection isStandalone />
      <SkillsSection />
      <Footer />
    </main>
  );
}
