"use client";

import { useQuery } from "@tanstack/react-query";
import { JobCard, JobCardData } from "@/components/job-card";

type Favorite = { id: string; job: JobCardData };

/** Liste des offres mises en favori par le candidat. */
export default function FavoritesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const res = await fetch("/api/favorites");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Favorite[];
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Offres favorites</h1>
      {isLoading && <p>Chargement…</p>}
      {data?.map((favorite) => <JobCard key={favorite.id} job={favorite.job} />)}
      {data?.length === 0 && (
        <p className="text-sm text-muted-foreground">Aucun favori enregistré.</p>
      )}
    </div>
  );
}
