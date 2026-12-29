"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { JobCard, JobCardData } from "@/components/job-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Company = {
  name: string;
  slug: string;
  description?: string | null;
  website?: string | null;
  location?: string | null;
  industry?: string | null;
  size?: string | null;
  jobs: JobCardData[];
};

/** Fiche publique d'une entreprise et de ses offres actives. */
export default function CompanyPage() {
  const params = useParams<{ slug: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ["company", params.slug],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${params.slug}`);
      if (!res.ok) throw new Error("Entreprise introuvable");
      return (await res.json()) as Company;
    },
  });

  if (isLoading) return <p>Chargement…</p>;
  if (!data) return <p>Entreprise introuvable.</p>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{data.name}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {[data.industry, data.location, data.size ? `${data.size} salariés` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="leading-7">{data.description}</p>
          {data.website && (
            <a href={data.website} className="text-sm underline" target="_blank" rel="noreferrer">
              {data.website}
            </a>
          )}
        </CardContent>
      </Card>
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Offres ouvertes</h2>
        {data.jobs.map((job) => (
          <JobCard key={job.id} job={{ ...job, company: { name: data.name, slug: data.slug } }} />
        ))}
      </div>
    </div>
  );
}
