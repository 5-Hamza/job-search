"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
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

export default function RecruiterJobsPage() {
  const { data } = useQuery({
    queryKey: ["recruiter-jobs"],
    queryFn: async () => {
      const res = await fetch("/api/recruiter/jobs");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as RecruiterJob[];
    },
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
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">{job.title}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {job.location} · {job._count.applications} candidature(s)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge>{CONTRACT_LABELS[job.contractType]}</Badge>
              <Badge variant="outline">{job.isActive ? "Active" : "Inactive"}</Badge>
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
