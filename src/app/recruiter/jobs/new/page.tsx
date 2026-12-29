"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTRACT_LABELS } from "@/lib/utils";

/** Publication d'une nouvelle offre par le recruteur. */
export default function NewJobPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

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

    const res = await fetch("/api/recruiter/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Publication impossible");
      return;
    }
    router.push("/recruiter/jobs");
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Publier une offre</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="title">Titre</Label>
            <Input id="title" name="title" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Lieu</Label>
            <Input id="location" name="location" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contractType">Contrat</Label>
            <select
              id="contractType"
              name="contractType"
              className="h-10 w-full rounded-md border px-3 text-sm"
              defaultValue="CDI"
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
              <Input id="salaryMin" name="salaryMin" type="number" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="salaryMax">Salaire max</Label>
              <Input id="salaryMax" name="salaryMax" type="number" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="keywords">Mots-clés</Label>
            <Input id="keywords" name="keywords" placeholder="react, typescript" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="remote" /> Télétravail possible
          </label>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" required minLength={20} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit">Publier</Button>
        </form>
      </CardContent>
    </Card>
  );
}
