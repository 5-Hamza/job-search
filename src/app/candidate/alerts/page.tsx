"use client";

import { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONTRACT_LABELS } from "@/lib/utils";

type Alert = {
  id: string;
  name: string;
  keyword?: string | null;
  location?: string | null;
  contractType?: string | null;
  isActive: boolean;
};

/** Création et suppression des alertes email du candidat. */
export default function AlertsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["alerts"],
    queryFn: async () => {
      const res = await fetch("/api/alerts");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Alert[];
    },
  });

  const create = useMutation({
    mutationFn: async (payload: Record<string, string>) => {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Création impossible");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`/api/alerts/${id}`, { method: "DELETE" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    create.mutate({
      name: String(form.get("name")),
      keyword: String(form.get("keyword") ?? ""),
      location: String(form.get("location") ?? ""),
      contractType: String(form.get("contractType") ?? ""),
    });
    event.currentTarget.reset();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Nouvelle alerte</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={onSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="name">Nom</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="keyword">Mot-clé</Label>
              <Input id="keyword" name="keyword" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="location">Lieu</Label>
              <Input id="location" name="location" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contractType">Contrat</Label>
              <select
                id="contractType"
                name="contractType"
                className="h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="">Tous</option>
                {Object.entries(CONTRACT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" className="w-full">
              Créer l&apos;alerte
            </Button>
          </form>
        </CardContent>
      </Card>
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Alertes email</h1>
        {data?.map((alert) => (
          <Card key={alert.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">{alert.name}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {[alert.keyword, alert.location, alert.contractType]
                    .filter(Boolean)
                    .join(" · ") || "Tous critères"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => remove.mutate(alert.id)}>
                Supprimer
              </Button>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
