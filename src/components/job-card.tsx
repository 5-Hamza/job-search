import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CONTRACT_LABELS, formatDate, formatSalary } from "@/lib/utils";

export type JobCardData = {
  id: string;
  slug: string;
  title: string;
  location: string;
  contractType: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  publishedAt: string | Date;
  remote?: boolean;
  source?: string;
  matchScore?: number | null;
  company: { name: string; slug?: string };
};

export function JobCard({ job }: { job: JobCardData }) {
  const href = job.source === "ADZUNA" ? `/jobs/${job.id}` : `/jobs/${job.slug}`;

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>
              <Link href={href} className="hover:underline">
                {job.title}
              </Link>
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {job.company.slug ? (
                <Link href={`/companies/${job.company.slug}`} className="hover:underline">
                  {job.company.name}
                </Link>
              ) : (
                job.company.name
              )}
            </p>
          </div>
          {typeof job.matchScore === "number" && (
            <Badge variant="default">{job.matchScore}% match</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2">
        <Badge>{CONTRACT_LABELS[job.contractType] ?? job.contractType}</Badge>
        <Badge variant="outline" className="gap-1">
          <MapPin className="h-3 w-3" />
          {job.location}
        </Badge>
        {job.remote && <Badge variant="outline">Télétravail</Badge>}
        {job.source === "ADZUNA" && <Badge variant="outline">Adzuna</Badge>}
        <span className="w-full text-sm text-muted-foreground sm:ml-auto sm:w-auto">
          {formatSalary(job.salaryMin, job.salaryMax)} · {formatDate(job.publishedAt)}
        </span>
      </CardContent>
    </Card>
  );
}
