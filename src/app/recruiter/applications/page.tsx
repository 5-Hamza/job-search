"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS, formatDate } from "@/lib/utils";

const STATUSES = Object.keys(STATUS_LABELS);

type Application = {
  id: string;
  status: string;
  resumeUrl: string;
  createdAt: string;
  job: { title: string };
  candidate: { user: { name: string | null; email: string } };
};

/** Candidatures reçues : consultation du CV et changement de statut. */
export default function RecruiterApplicationsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["recruiter-applications"],
    queryFn: async () => {
      const res = await fetch("/api/recruiter/applications");
      if (!res.ok) throw new Error("Erreur");
      return (await res.json()) as Application[];
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await fetch(`/api/recruiter/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["recruiter-applications"] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Candidatures reçues</h1>
      {data?.map((application) => (
        <Card key={application.id}>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base">{application.candidate.user.name}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {application.job.title} · {application.candidate.user.email} ·{" "}
                {formatDate(application.createdAt)}
              </p>
              <a href={application.resumeUrl} className="text-sm underline" target="_blank" rel="noreferrer">
                Voir le CV
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Badge>{STATUS_LABELS[application.status]}</Badge>
              <select
                className="h-9 rounded-md border px-2 text-sm"
                value={application.status}
                onChange={(e) =>
                  update.mutate({ id: application.id, status: e.target.value })
                }
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
