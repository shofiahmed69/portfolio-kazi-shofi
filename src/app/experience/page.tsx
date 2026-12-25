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

      <div className="relative z-10 max-w-7xl mx-auto px-4 pt-8 pb-2">
        <h1 className="text-4xl font-extrabold text-white text-center font-mono mb-4">
          Professional Work & Skill Matrix
        </h1>
        <p className="text-neutral-400 text-center max-w-2xl mx-auto text-sm sm:text-base mb-2">
          Career history as Full-Stack Developer at US-based ScholarPass (February 2026 – November 2026), alongside mastery in web and mobile engineering technologies.
        </p>
      </div>

      <ExperienceSection />
      <SkillsSection />
      <Footer />
    </main>
  );
}
