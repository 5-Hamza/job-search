"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { CONTRACT_LABELS, formatDate, formatSalary } from "@/lib/utils";

type JobDetail = {
  id: string;
  title: string;
  description: string;
  location: string;
  contractType: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  publishedAt: string;
  remote: boolean;
  source?: string;
  externalUrl?: string | null;
  matchScore?: number | null;
  isFavorite?: boolean;
  hasApplied?: boolean;
  company: { name: string; slug: string; location?: string | null };
};

/** Fiche offre : détail, favori et candidature PDF. */
export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [coverLetter, setCoverLetter] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/jobs/${params.id}`);
      if (!res.ok) throw new Error("Offre introuvable");
      return (await res.json()) as JobDetail;
    },
  });

  const favorite = useMutation({
    mutationFn: async () => {
      if (!job) return;
      if (job.isFavorite) {
        await fetch(`/api/favorites?jobId=${job.id}`, { method: "DELETE" });
      } else {
        await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId: job.id }),
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["job", params.id] }),
  });

  const apply = useMutation({
    mutationFn: async () => {
      if (!job) return;
      const form = new FormData();
      if (coverLetter) form.set("coverLetter", coverLetter);
      if (resume) form.set("resume", resume);
      const res = await fetch(`/api/jobs/${job.id}/apply`, {
        method: "POST",
        body: form,
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Candidature impossible");
      return payload;
    },
    onSuccess: () => {
      setMessage("Candidature envoyée.");
      queryClient.invalidateQueries({ queryKey: ["job", params.id] });
    },
    onError: (err: Error) => setMessage(err.message),
  });

  if (isLoading) return <p>Chargement…</p>;
  if (!job) return <p>Offre introuvable.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{CONTRACT_LABELS[job.contractType]}</Badge>
            {job.remote && <Badge variant="outline">Télétravail</Badge>}
            {typeof job.matchScore === "number" && (
              <Badge variant="default">{job.matchScore}% match</Badge>
            )}
          </div>
          <CardTitle className="text-2xl">{job.title}</CardTitle>
          <p className="text-muted-foreground">
            <Link href={`/companies/${job.company.slug}`} className="hover:underline">
              {job.company.name}
            </Link>{" "}
            · {job.location} · {formatDate(job.publishedAt)}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="font-medium">{formatSalary(job.salaryMin, job.salaryMax)}</p>
          <p className="whitespace-pre-wrap leading-7 text-sm">{job.description}</p>
          {job.source === "ADZUNA" && job.externalUrl && (
            <a
              href={job.externalUrl}
              className="text-sm underline"
              target="_blank"
              rel="noreferrer"
            >
              Voir l&apos;offre originale sur Adzuna
            </a>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Postuler</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {session?.user.role === "CANDIDATE" ? (
            <>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => favorite.mutate()}
              >
                {job.isFavorite ? "Retirer des favoris" : "Sauvegarder"}
              </Button>
              {job.hasApplied ? (
                <p className="text-sm text-muted-foreground">Candidature déjà envoyée.</p>
              ) : (
                <>
                  <Textarea
                    placeholder="Lettre de motivation (optionnel)"
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                  />
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => setResume(e.target.files?.[0] ?? null)}
                    className="text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Si un CV est déjà enregistré, l&apos;upload est optionnel.
                  </p>
                  <Button
                    className="w-full"
                    disabled={apply.isPending}
                    onClick={() => apply.mutate()}
                  >
                    Candidature en un clic
                  </Button>
                </>
              )}
              {message && <p className="text-sm">{message}</p>}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              <Link href="/login" className="underline">
                Connectez-vous
              </Link>{" "}
              en tant que candidat pour postuler.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
