import type { Metadata } from "next";
import { StarsBackground } from "@/components/ui/stars-background";
import { ShootingStars } from "@/components/ui/shooting-stars";
import { PreviewGateCard } from "@/components/preview-gate-card";
import { validatePreviewTarget } from "@/lib/preview-gate";

export const metadata: Metadata = {
  title: "Prototype Evaluation Gate | MidasCreed",
  description:
    "Review and accept MidasCreed's Prototype Evaluation & Confidentiality Terms to access your Sprint 0 preview.",
  robots: { index: false, follow: false },
};

interface PreviewSlugPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ target?: string }>;
}

export default async function PreviewSlugPage({
  params,
  searchParams,
}: PreviewSlugPageProps) {
  const { slug } = await params;
  const { target } = await searchParams;

  const validated = validatePreviewTarget({
    slug,
    target: target ?? null,
  });

  return (
    <div className="relative min-h-screen overflow-hidden flex items-center justify-center py-24 px-4">
      <StarsBackground className="z-0" />
      <ShootingStars className="z-0" />
      <div className="relative z-10 w-full flex justify-center">
        <PreviewGateCard
          slug={validated?.slug}
          projectName={validated?.projectName}
          hostname={validated?.hostname}
          targetUrl={validated?.targetUrl}
          isValidTarget={Boolean(validated)}
        />
      </div>
    </div>
  );
}
