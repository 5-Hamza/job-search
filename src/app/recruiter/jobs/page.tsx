"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { CONTRACT_LABELS } from "@/lib/utils";

type RecruiterJob = {
  id: string;
  title: string;
  location: string;
  contractType: string;
  isActive: boolean;
  _count: { applications: number };
};

/** Liste des offres du recruteur, avec modification, désactivation et suppression. */
export default function RecruiterJobsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["recruiter-jobs"],
    queryFn: async () => {
      const res = await fetch("/api/recruiter/jobs");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as RecruiterJob[];
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/recruiter/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error("Mise à jour impossible");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/recruiter/jobs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Suppression impossible");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Mes offres</h1>
        <Button asChild>
          <Link href="/recruiter/jobs/new">Nouvelle offre</Link>
        </Button>
      </div>
      {data?.map((job) => (
        <Card key={job.id}>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base">{job.title}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {job.location} · {job._count.applications} candidature(s)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{CONTRACT_LABELS[job.contractType]}</Badge>
              <Badge variant="outline">{job.isActive ? "Active" : "Inactive"}</Badge>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/recruiter/jobs/${job.id}/edit`}>Modifier</Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggle.mutate({ id: job.id, isActive: !job.isActive })}
              >
                {job.isActive ? "Désactiver" : "Réactiver"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (window.confirm("Supprimer cette offre ?")) {
                    remove.mutate(job.id);
                  }
                }}
              >
                Supprimer
              </Button>
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
