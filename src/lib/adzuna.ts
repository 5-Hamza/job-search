import { ContractType, JobSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

export type ExternalJob = {
  externalId: string;
  title: string;
  description: string;
  location: string;
  contractType: ContractType;
  salaryMin: number | null;
  salaryMax: number | null;
  companyName: string;
  externalUrl: string;
  publishedAt: Date;
  source: JobSource;
};

export function isAdzunaEnabled() {
  return Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
}

/**
 * Récupère des offres Adzuna si les clés sont présentes.
 * Sinon retourne une liste vide : l'app s'appuie alors sur le seed local.
 */
export async function fetchAdzunaJobs(params: {
  keyword?: string;
  location?: string;
  page?: number;
}): Promise<ExternalJob[]> {
  if (!isAdzunaEnabled()) return [];

  const country = process.env.ADZUNA_COUNTRY ?? "fr";
  const page = params.page ?? 1;
  const search = new URLSearchParams({
    app_id: process.env.ADZUNA_APP_ID as string,
    app_key: process.env.ADZUNA_APP_KEY as string,
    results_per_page: "10",
    what: params.keyword ?? "",
    where: params.location ?? "",
    content_type: "application/json",
  });

  try {
    const response = await fetch(
      `https://api.adzuna.com/v1/api/jobs/${country}/search/${page}?${search.toString()}`,
      { next: { revalidate: 300 } },
    );

    if (!response.ok) {
      console.error("[adzuna] Réponse non OK", response.status);
      return [];
    }

    const data = (await response.json()) as {
      results?: Array<{
        id: string;
        title: string;
        description: string;
        location?: { display_name?: string };
        salary_min?: number;
        salary_max?: number;
        company?: { display_name?: string };
        redirect_url?: string;
        created?: string;
        contract_time?: string;
        contract_type?: string;
      }>;
    };

    return (data.results ?? []).map((item) => ({
      externalId: String(item.id),
      title: item.title,
      description: item.description,
      location: item.location?.display_name ?? "Non précisé",
      contractType: mapContract(item.contract_type, item.contract_time),
      salaryMin: item.salary_min ? Math.round(item.salary_min) : null,
      salaryMax: item.salary_max ? Math.round(item.salary_max) : null,
      companyName: item.company?.display_name ?? "Entreprise Adzuna",
      externalUrl: item.redirect_url ?? "",
      publishedAt: item.created ? new Date(item.created) : new Date(),
      source: JobSource.ADZUNA,
    }));
  } catch (error) {
    console.error("[adzuna] Échec de récupération", error);
    return [];
  }
}

/** Enregistre les offres Adzuna pour que /jobs/adzuna-… puisse les afficher. */
export async function persistAdzunaJobs(jobs: ExternalJob[]) {
  for (const job of jobs) {
    const slug = `adzuna-${job.externalId}`;
    const companySlug =
      slugify(`adzuna-${job.companyName}`) || `adzuna-${job.externalId}`;
    const company = await prisma.company.upsert({
      where: { slug: companySlug },
      update: { name: job.companyName, location: job.location },
      create: {
        name: job.companyName,
        slug: companySlug,
        location: job.location,
        description: "Entreprise référencée via Adzuna.",
      },
    });

    await prisma.job.upsert({
      where: { slug },
      update: {
        title: job.title,
        description: job.description,
        location: job.location,
        contractType: job.contractType,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        source: JobSource.ADZUNA,
        externalId: job.externalId,
        externalUrl: job.externalUrl,
        publishedAt: job.publishedAt,
        companyId: company.id,
        isActive: true,
      },
      create: {
        title: job.title,
        slug,
        description: job.description,
        location: job.location,
        contractType: job.contractType,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        keywords: [],
        source: JobSource.ADZUNA,
        externalId: job.externalId,
        externalUrl: job.externalUrl,
        publishedAt: job.publishedAt,
        companyId: company.id,
      },
    });
  }
}

function mapContract(
  contractType?: string,
  contractTime?: string,
): ContractType {
  if (contractType === "permanent") return ContractType.CDI;
  if (contractType === "contract") return ContractType.CDD;
  if (contractTime === "part_time") return ContractType.CDD;
  return ContractType.CDI;
}
