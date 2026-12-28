export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { ContractType } from "@prisma/client";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { searchJobs } from "@/lib/jobs";

/** Recherche d'offres avec filtres combinables. Session obligatoire. */
export async function GET(request: Request) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const contractTypes = searchParams
    .getAll("contractType")
    .flatMap((value) => value.split(","))
    .filter((value): value is ContractType =>
      Object.values(ContractType).includes(value as ContractType),
    );

  let candidateSkills: string[] | undefined;

  if (session.user.role === "CANDIDATE") {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
    });
    candidateSkills = profile?.skills;
  }

  const salaryMin = searchParams.get("salaryMin");
  const salaryMax = searchParams.get("salaryMax");

  const result = await searchJobs({
    q: searchParams.get("q") ?? undefined,
    location: searchParams.get("location") ?? undefined,
    contractTypes: contractTypes.length ? contractTypes : undefined,
    salaryMin: salaryMin ? Number(salaryMin) : undefined,
    salaryMax: salaryMax ? Number(salaryMax) : undefined,
    page: Math.max(1, Number(searchParams.get("page") ?? "1") || 1),
    pageSize: Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? "10") || 10)),
    candidateSkills,
  });

  return NextResponse.json(result);
}
