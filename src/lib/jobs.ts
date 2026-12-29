import { ContractType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fetchAdzunaJobs, isAdzunaEnabled, persistAdzunaJobs } from "@/lib/adzuna";
import { computeMatchScore } from "@/lib/matching";

export type JobSearchInput = {
  q?: string;
  location?: string;
  contractTypes?: ContractType[];
  salaryMin?: number;
  salaryMax?: number;
  page?: number;
  pageSize?: number;
  candidateSkills?: string[];
};

/** Construit le filtre Prisma pour une recherche combinable. */
export function buildJobWhere(input: JobSearchInput): Prisma.JobWhereInput {
  const where: Prisma.JobWhereInput = { isActive: true };
  const and: Prisma.JobWhereInput[] = [];

  if (input.q) {
    and.push({
      OR: [
        { title: { contains: input.q, mode: "insensitive" } },
        { description: { contains: input.q, mode: "insensitive" } },
        { keywords: { has: input.q.toLowerCase() } },
        { company: { name: { contains: input.q, mode: "insensitive" } } },
      ],
    });
  }

  if (input.location) {
    and.push({
      location: { contains: input.location, mode: "insensitive" },
    });
  }

  if (input.contractTypes?.length) {
    and.push({ contractType: { in: input.contractTypes } });
  }

  if (typeof input.salaryMin === "number") {
    and.push({
      OR: [{ salaryMax: { gte: input.salaryMin } }, { salaryMax: null }],
    });
  }

  if (typeof input.salaryMax === "number") {
    and.push({
      OR: [{ salaryMin: { lte: input.salaryMax } }, { salaryMin: null }],
    });
  }

  if (and.length) where.AND = and;
  return where;
}

export async function searchJobs(input: JobSearchInput) {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 10));

  // Persiste les offres Adzuna avant la recherche locale pour ouvrir /jobs/adzuna-…
  if (isAdzunaEnabled()) {
    const remote = await fetchAdzunaJobs({
      keyword: input.q,
      location: input.location,
      page,
    });
    await persistAdzunaJobs(remote);
  }

  const where = buildJobWhere(input);

  const [total, jobs] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      include: { company: true },
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const items = jobs.map((job) => ({
    ...job,
    matchScore: input.candidateSkills
      ? computeMatchScore(input.candidateSkills, job)
      : null,
  }));

  return {
    items,
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    adzunaEnabled: isAdzunaEnabled(),
  };
}
