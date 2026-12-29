"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS, formatDate } from "@/lib/utils";

type Application = {
  id: string;
  status: string;
  createdAt: string;
  job: { title: string; slug: string; company: { name: string } };
};

/** Dashboard candidat : suivi des candidatures et de leurs statuts. */
export default function CandidateDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["applications"],
    queryFn: async () => {
      const res = await fetch("/api/applications");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Application[];
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard candidat</h1>
        <p className="text-sm text-muted-foreground">
          Suivez vos candidatures et leurs statuts.{" "}
          <Link href="/candidate/profile" className="underline">
            Modifier le profil
          </Link>
        </p>
      </div>
      {isLoading && <p>Chargement…</p>}
      <div className="space-y-3">
        {data?.map((application) => (
          <Card key={application.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">
                  <Link href={`/jobs/${application.job.slug}`} className="hover:underline">
                    {application.job.title}
                  </Link>
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {application.job.company.name} · {formatDate(application.createdAt)}
                </p>
              </div>
              <Badge>{STATUS_LABELS[application.status]}</Badge>
            </CardHeader>
            <CardContent />
          </Card>
        ))}
        {data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucune candidature pour le moment.</p>
        )}
      </div>
    </div>
  );
}
