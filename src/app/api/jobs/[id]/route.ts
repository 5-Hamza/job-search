export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeMatchScore } from "@/lib/matching";
import { fetchAdzunaJobs, isAdzunaEnabled, persistAdzunaJobs } from "@/lib/adzuna";

type Params = { params: Promise<{ id: string }> };

/** Détail d'une offre locale ou Adzuna. Session obligatoire. */
export async function GET(_request: Request, { params }: Params) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  let job = await prisma.job.findFirst({
    where: id.startsWith("adzuna-")
      ? {
          OR: [
            { slug: id },
            { externalId: id.slice("adzuna-".length), source: "ADZUNA" },
          ],
        }
      : { OR: [{ id }, { slug: id }] },
    include: { company: true },
  });

  // Si la fiche Adzuna n'est pas encore en base, on la récupère puis on la persiste.
  if (!job && id.startsWith("adzuna-") && isAdzunaEnabled()) {
    const remote = await fetchAdzunaJobs({});
    await persistAdzunaJobs(remote);
    job = await prisma.job.findFirst({
      where: { OR: [{ slug: id }, { externalId: id.slice("adzuna-".length) }] },
      include: { company: true },
    });
  }

  if (!job) {
    return NextResponse.json({ error: "Offre introuvable" }, { status: 404 });
  }

  let matchScore: number | null = null;
  let isFavorite = false;
  let hasApplied = false;

  if (session.user.role === "CANDIDATE") {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
    });
    if (profile) {
      matchScore = computeMatchScore(profile.skills, job);
      isFavorite = Boolean(
        await prisma.favorite.findUnique({
          where: {
            candidateId_jobId: { candidateId: profile.id, jobId: job.id },
          },
        }),
      );
      hasApplied = Boolean(
        await prisma.application.findUnique({
          where: {
            jobId_candidateId: { jobId: job.id, candidateId: profile.id },
          },
        }),
      );
    }
  }

  return NextResponse.json({ ...job, matchScore, isFavorite, hasApplied });
}
