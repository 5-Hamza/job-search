"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Dashboard = {
  company: { name: string };
  stats: { jobs: number; applications: number; pending: number };
};

/** Dashboard recruteur : statistiques de l'entreprise. */
export default function RecruiterDashboardPage() {
  const { data } = useQuery({
    queryKey: ["recruiter-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/recruiter/dashboard");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Dashboard;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard recruteur</h1>
          <p className="text-sm text-muted-foreground">{data?.company.name}</p>
        </div>
        <Button asChild>
          <Link href="/recruiter/jobs/new">Publier une offre</Link>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Offres</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{data?.stats.jobs ?? "—"}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Candidatures</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {data?.stats.applications ?? "—"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>En attente</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{data?.stats.pending ?? "—"}</CardContent>
        </Card>
      </div>
    </div>
  );
}
