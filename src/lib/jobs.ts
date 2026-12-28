import { ContractType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fetchAdzunaJobs, isAdzunaEnabled } from "@/lib/adzuna";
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

  const local = jobs.map((job) => ({
    ...job,
    matchScore: input.candidateSkills
      ? computeMatchScore(input.candidateSkills, job)
      : null,
  }));

  // Les offres Adzuna ne sont fusionnées que sur la première page, en complément.
  let external: Array<Record<string, unknown>> = [];
  if (isAdzunaEnabled() && page === 1) {
    const remote = await fetchAdzunaJobs({
      keyword: input.q,
      location: input.location,
    });
    external = remote
      .filter((job) =>
        input.contractTypes?.length
          ? input.contractTypes.includes(job.contractType)
          : true,
      )
      .map((job) => ({
        id: `adzuna-${job.externalId}`,
        title: job.title,
        slug: `adzuna-${job.externalId}`,
        description: job.description,
        location: job.location,
        contractType: job.contractType,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        keywords: [],
        remote: false,
        isActive: true,
        source: job.source,
        externalUrl: job.externalUrl,
        publishedAt: job.publishedAt,
        company: {
          id: `adzuna-${job.companyName}`,
          name: job.companyName,
          slug: "",
          location: job.location,
        },
        matchScore: input.candidateSkills
          ? computeMatchScore(input.candidateSkills, {
              title: job.title,
              description: job.description,
              keywords: [],
            })
          : null,
      }));
  }

  return {
    items: [...local, ...external],
    total: total + external.length,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    adzunaEnabled: isAdzunaEnabled(),
  };
}
