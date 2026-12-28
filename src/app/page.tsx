"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { JobCard, JobCardData } from "@/components/job-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONTRACT_LABELS } from "@/lib/utils";

const CONTRACTS = Object.keys(CONTRACT_LABELS);

type JobsResponse = {
  items: JobCardData[];
  total: number;
  page: number;
  pageCount: number;
  adzunaEnabled: boolean;
};

/** Page d'accueil : recherche avancée et filtres combinables. */
export default function HomePage() {
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [contracts, setContracts] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [submitted, setSubmitted] = useState({
    q: "",
    location: "",
    salaryMin: "",
    salaryMax: "",
    contracts: [] as string[],
  });

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (submitted.q) params.set("q", submitted.q);
    if (submitted.location) params.set("location", submitted.location);
    if (submitted.salaryMin) params.set("salaryMin", submitted.salaryMin);
    if (submitted.salaryMax) params.set("salaryMax", submitted.salaryMax);
    submitted.contracts.forEach((c) => params.append("contractType", c));
    params.set("page", String(page));
    return params.toString();
  }, [submitted, page]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["jobs", queryString],
    queryFn: async () => {
      const res = await fetch(`/api/jobs?${queryString}`);
      if (!res.ok) throw new Error("Impossible de charger les offres");
      return (await res.json()) as JobsResponse;
    },
  });

  function toggleContract(value: string) {
    setContracts((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-5 rounded-lg border bg-card p-4">
        <div>
          <h1 className="text-xl font-semibold">Recherche d&apos;offres</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Combinez mot-clé, lieu, contrat et salaire.
          </p>
        </div>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSubmitted({ q, location, salaryMin, salaryMax, contracts });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="q">Mot-clé</Label>
            <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="React, produit…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Lieu</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Paris, Lyon…"
            />
          </div>
          <div className="space-y-2">
            <Label>Type de contrat</Label>
            {CONTRACTS.map((contract) => (
              <label key={contract} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={contracts.includes(contract)}
                  onCheckedChange={() => toggleContract(contract)}
                />
                {CONTRACT_LABELS[contract]}
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="salaryMin">Salaire min</Label>
              <Input
                id="salaryMin"
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="salaryMax">Salaire max</Label>
              <Input
                id="salaryMax"
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" className="w-full">
            Rechercher
          </Button>
        </form>
      </aside>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {data ? `${data.total} offre${data.total > 1 ? "s" : ""}` : "Chargement…"}
            {data?.adzunaEnabled ? " · Adzuna activé" : ""}
          </p>
        </div>
        {isLoading && <p>Chargement des offres…</p>}
        {error && (
          <p className="text-sm text-destructive">
            Impossible de charger les offres. Vérifiez que PostgreSQL est démarré et que le seed a été exécuté.
          </p>
        )}
        <div className="space-y-3">
          {data?.items.map((job) => <JobCard key={job.id} job={job} />)}
        </div>
        {data && data.pageCount > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Précédent
            </Button>
            <span className="text-sm">
              Page {data.page} / {data.pageCount}
            </span>
            <Button
              variant="outline"
              disabled={page >= data.pageCount}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
