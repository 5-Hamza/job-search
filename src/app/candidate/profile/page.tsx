"use client";

import { FormEvent, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Profile = {
  headline?: string | null;
  bio?: string | null;
  location?: string | null;
  skills: string[];
  phone?: string | null;
};

/** Profil candidat : compétences utilisées pour le score de matching. */
export default function CandidateProfilePage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["candidate-profile"],
    queryFn: async () => {
      const res = await fetch("/api/candidate/profile");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Profile;
    },
  });
  const [skills, setSkills] = useState("");

  useEffect(() => {
    if (data?.skills) setSkills(data.skills.join(", "));
  }, [data]);

  const save = useMutation({
    mutationFn: async (payload: Profile) => {
      const res = await fetch("/api/candidate/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Enregistrement impossible");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["candidate-profile"] }),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({
      headline: String(form.get("headline") ?? ""),
      bio: String(form.get("bio") ?? ""),
      location: String(form.get("location") ?? ""),
      phone: String(form.get("phone") ?? ""),
      skills: skills
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    });
  }

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle>Profil candidat</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="headline">Titre</Label>
            <Input id="headline" name="headline" defaultValue={data?.headline ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Lieu</Label>
            <Input id="location" name="location" defaultValue={data?.location ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Téléphone</Label>
            <Input id="phone" name="phone" defaultValue={data?.phone ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="skills">Compétences (séparées par des virgules)</Label>
            <Input id="skills" value={skills} onChange={(e) => setSkills(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" name="bio" defaultValue={data?.bio ?? ""} />
          </div>
          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}
