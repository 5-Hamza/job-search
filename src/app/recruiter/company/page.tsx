"use client";

import { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Company = {
  name: string;
  description?: string | null;
  website?: string | null;
  location?: string | null;
  industry?: string | null;
  size?: string | null;
};

/** Profil entreprise éditable par le recruteur. */
export default function RecruiterCompanyPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["recruiter-company"],
    queryFn: async () => {
      const res = await fetch("/api/recruiter/company");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Company;
    },
  });

  const save = useMutation({
    mutationFn: async (payload: Company) => {
      const res = await fetch("/api/recruiter/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Enregistrement impossible");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["recruiter-company"] }),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({
      name: String(form.get("name")),
      description: String(form.get("description") ?? ""),
      website: String(form.get("website") ?? ""),
      location: String(form.get("location") ?? ""),
      industry: String(form.get("industry") ?? ""),
      size: String(form.get("size") ?? ""),
    });
  }

  if (!data) return <p>Chargement…</p>;

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle>Profil entreprise</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="name">Nom</Label>
            <Input id="name" name="name" defaultValue={data.name} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="industry">Secteur</Label>
            <Input id="industry" name="industry" defaultValue={data.industry ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Lieu</Label>
            <Input id="location" name="location" defaultValue={data.location ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="size">Taille</Label>
            <Input id="size" name="size" defaultValue={data.size ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="website">Site web</Label>
            <Input id="website" name="website" defaultValue={data.website ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={data.description ?? ""} />
          </div>
          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}
