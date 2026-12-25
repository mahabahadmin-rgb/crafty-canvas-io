import type { Metadata } from "next";
import { HeroSection } from "@/components/sections/hero-section";
import { AssetsCarousel } from "@/components/sections/assets-carousel";
import { ContributionsShowcase } from "@/components/sections/contributions-showcase";
import { AboutHighlights } from "@/components/sections/about-highlights";
import { RealEstateServices } from "@/components/sections/real-estate-services";
import { MediaCenter } from "@/components/sections/media-center";
import { KnowledgeLibrary } from "@/components/sections/knowledge-library";
import { FinalCTA } from "@/components/sections/final-cta";

// Reads the database, so edits show up without a redeploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <AssetsCarousel />
      <ContributionsShowcase />
      <AboutHighlights />
      <RealEstateServices />
      <MediaCenter />
      <KnowledgeLibrary />
      <FinalCTA />
    </>
  );
}
