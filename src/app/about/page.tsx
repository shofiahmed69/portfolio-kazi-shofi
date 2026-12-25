import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackgroundCanvas from "@/components/BackgroundCanvas";
import CustomCursor from "@/components/CustomCursor";
import AboutSection from "@/components/AboutSection";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_CONFIG } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Kazi Shofi Ahmed | Full-Stack Software Engineer",
  description:
    "Learn about Kazi Shofi Ahmed — Full-Stack Software Engineer (ScholarPass, Feb–Nov 2026) and BSc student at Noakhali Science & Technology University (NSTU).",
  alternates: {
    canonical: `${SITE_CONFIG.url}/about`,
  },
};

export default function AboutPage() {
  const aboutSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${SITE_CONFIG.url}/about`,
    name: "About Kazi Shofi Ahmed",
    mainEntity: {
      "@id": `${SITE_CONFIG.url}/#person`,
    },
  };

  return (
    <main className="relative min-h-screen bg-[#050505] text-neutral-100 overflow-x-hidden pt-20">
      <JsonLd data={aboutSchema} />
      <CustomCursor />
      <BackgroundCanvas />
      <Navbar />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 pt-8 pb-2">
        <h1 className="text-4xl font-extrabold text-white text-center font-mono mb-4">
          About Kazi Shofi Ahmed
        </h1>
        <p className="text-neutral-400 text-center max-w-2xl mx-auto text-sm sm:text-base mb-2">
          Full-Stack Software Engineer (ScholarPass, Feb–Nov 2026) and Software Engineering student at NSTU specializing in scalable systems, NestJS, Next.js, and cloud databases.
        </p>
      </div>

      <AboutSection />
      <Footer />
    </main>
  );
}
