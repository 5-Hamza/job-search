"use client";

import { FormEvent, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTRACT_LABELS } from "@/lib/utils";

type RecruiterJob = {
  id: string;
  title: string;
  description: string;
  location: string;
  contractType: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  keywords: string[];
  remote: boolean;
};

/** Formulaire de modification d'une offre existante. */
export default function EditJobPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data: jobs, isLoading } = useQuery({
    queryKey: ["recruiter-jobs"],
    queryFn: async () => {
      const res = await fetch("/api/recruiter/jobs");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as RecruiterJob[];
    },
  });

  const job = useMemo(
    () => jobs?.find((item) => item.id === params.id),
    [jobs, params.id],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      title: String(form.get("title")),
      description: String(form.get("description")),
      location: String(form.get("location")),
      contractType: String(form.get("contractType")),
      salaryMin: form.get("salaryMin") ? Number(form.get("salaryMin")) : null,
      salaryMax: form.get("salaryMax") ? Number(form.get("salaryMax")) : null,
      keywords: String(form.get("keywords") ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      remote: form.get("remote") === "on",
    };

    const res = await fetch(`/api/recruiter/jobs/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Modification impossible");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] });
    router.push("/recruiter/jobs");
    router.refresh();
  }

  if (isLoading) return <p>Chargement…</p>;
  if (!job) return <p>Offre introuvable.</p>;

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Modifier l&apos;offre</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="title">Titre</Label>
            <Input id="title" name="title" required defaultValue={job.title} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Lieu</Label>
            <Input id="location" name="location" required defaultValue={job.location} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contractType">Contrat</Label>
            <select
              id="contractType"
              name="contractType"
              className="h-10 w-full rounded-md border px-3 text-sm"
              defaultValue={job.contractType}
            >
              {Object.entries(CONTRACT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="salaryMin">Salaire min</Label>
              <Input
                id="salaryMin"
                name="salaryMin"
                type="number"
                defaultValue={job.salaryMin ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="salaryMax">Salaire max</Label>
              <Input
                id="salaryMax"
                name="salaryMax"
                type="number"
                defaultValue={job.salaryMax ?? ""}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="keywords">Mots-clés</Label>
            <Input
              id="keywords"
              name="keywords"
              defaultValue={job.keywords.join(", ")}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="remote" defaultChecked={job.remote} /> Télétravail possible
          </label>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              required
              minLength={20}
              defaultValue={job.description}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}
