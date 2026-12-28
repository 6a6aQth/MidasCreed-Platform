"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Clock,
  FileWarning,
  ArrowRight,
  AlertTriangle,
  Globe,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PREVIEW_TERMS_VERSION } from "@/lib/preview-gate";

interface PreviewGateCardProps {
  slug?: string;
  projectName?: string;
  hostname?: string;
  targetUrl?: string;
  isValidTarget: boolean;
}

export function PreviewGateCard({
  slug,
  projectName,
  hostname,
  targetUrl,
  isValidTarget,
}: PreviewGateCardProps) {
  const [accepted, setAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isValidTarget || !slug || !projectName || !hostname || !targetUrl) {
    return (
      <Card className="border-beam max-w-xl w-full bg-card/90 backdrop-blur-md">
        <CardHeader className="space-y-3">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Invalid Preview Target
            </span>
          </div>
          <CardTitle className="text-2xl">
            Unable to Verify Prototype Destination
          </CardTitle>
          <CardDescription>
            This gate only authorizes access to verified{" "}
            <span className="text-foreground font-medium">
              *.midascreed.com
            </span>{" "}
            prototype environments. Please launch the preview from the link
            provided by MidasCreed.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex justify-between items-center border-t border-border/60 pt-6">
          <span className="text-xs text-muted-foreground">
            Open-redirect protection active
          </span>
          <Button asChild variant="outline">
            <Link href="/">Return to MidasCreed</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!accepted || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/preview/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accepted: true,
          slug,
          target: targetUrl,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        redirectUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.redirectUrl) {
        setError(
          data.error ||
            "Could not authorize prototype access. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      window.location.assign(data.redirectUrl);
    } catch {
      setError("Network error while recording acceptance. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-beam max-w-2xl w-full bg-card/90 backdrop-blur-md shadow-2xl">
      <CardHeader className="space-y-4 border-b border-border/60 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge
            variant="outline"
            className="border-secondary/40 bg-secondary/10 text-secondary px-3 py-1"
          >
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
            Protected Prototype Gate
          </Badge>
          <span className="text-xs font-mono text-muted-foreground">
            Terms {PREVIEW_TERMS_VERSION}
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            Client Prototype Environment
          </p>
          <CardTitle className="text-2xl sm:text-3xl font-bold tracking-tight">
            {projectName}
          </CardTitle>
          <div className="flex items-center gap-2 text-sm text-secondary">
            <Globe className="h-4 w-4 shrink-0" />
            <span className="font-mono break-all">{hostname}</span>
          </div>
        </div>

        <CardDescription className="text-sm sm:text-base leading-relaxed">
          Before entering this Sprint 0 prototype environment, please review and
          accept MidasCreed&apos;s Prototype Evaluation &amp; Confidentiality
          Terms below.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6 pt-6">
          <div className="rounded-lg border border-border/80 bg-background/60 p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Prototype Evaluation &amp; Confidentiality Terms
            </h2>

            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-3">
                <Lock className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">
                    Exclusive IP Ownership:
                  </strong>{" "}
                  All source code, architecture, designs, workflows, and
                  underlying intellectual property in this prototype remain the
                  sole and exclusive property of MidasCreed unless and until
                  explicitly transferred under a signed commercial agreement.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">
                    Evaluation-Only License:
                  </strong>{" "}
                  Access is granted strictly for internal stakeholder review and
                  functional evaluation of the proposed solution. Production
                  deployment or commercial use is not permitted under this
                  preview.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <FileWarning className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">
                    Non-Disclosure &amp; Anti-Reverse-Engineering:
                  </strong>{" "}
                  You may not copy, scrape, redistribute, share access with
                  third-party developers or agencies, or attempt to
                  reverse-engineer or replicate any part of this prototype.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">
                    20-Day Sprint 0 Grace Period:
                  </strong>{" "}
                  Your evaluation access remains active for a 20-day Sprint 0
                  grace period from acceptance, after which the prototype may be
                  archived or require a formal engagement to continue.
                </span>
              </li>
            </ul>
          </div>

          <div className="flex items-start space-x-3 rounded-lg border border-border/80 bg-muted/30 p-4">
            <Checkbox
              id="accept-prototype-terms"
              checked={accepted}
              onCheckedChange={(checked) => setAccepted(checked === true)}
              className="mt-0.5"
              required
            />
            <label
              htmlFor="accept-prototype-terms"
              className="text-sm font-medium leading-snug text-foreground cursor-pointer select-none"
            >
              I have read and agree to MidasCreed&apos;s Prototype Evaluation
              &amp; Confidentiality Terms.
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/60 bg-destructive/10 px-4 py-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-border/60 pt-6">
          <p className="text-xs text-muted-foreground">
            Acceptance is logged with timestamp and session metadata for
            confidentiality compliance.
          </p>
          <Button
            type="submit"
            disabled={!accepted || isSubmitting}
            className="blue-gradient button-glow text-white font-semibold w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              "Authorizing Access..."
            ) : (
              <>
                I Agree &amp; Launch Prototype
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
