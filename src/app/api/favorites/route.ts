export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getCandidate() {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) return null;
  return prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
}

/** Liste des offres favorites. */
export async function GET() {
  const profile = await getCandidate();
  if (!profile) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const favorites = await prisma.favorite.findMany({
    where: { candidateId: profile.id },
    include: { job: { include: { company: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(favorites);
}

/** Ajoute une offre aux favoris. */
export async function POST(request: Request) {
  const profile = await getCandidate();
  if (!profile) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { jobId } = (await request.json()) as { jobId?: string };
  if (!jobId) {
    return NextResponse.json({ error: "jobId requis" }, { status: 400 });
  }

  const job = await prisma.job.findFirst({
    where: { id: jobId, isActive: true },
  });
  if (!job) {
    return NextResponse.json({ error: "Offre introuvable" }, { status: 404 });
  }

  const favorite = await prisma.favorite.upsert({
    where: { candidateId_jobId: { candidateId: profile.id, jobId } },
    update: {},
    create: { candidateId: profile.id, jobId },
  });

  return NextResponse.json(favorite, { status: 201 });
}

/** Retire une offre des favoris. */
export async function DELETE(request: Request) {
  const profile = await getCandidate();
  if (!profile) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  if (!jobId) {
    return NextResponse.json({ error: "jobId requis" }, { status: 400 });
  }

  await prisma.favorite.deleteMany({
    where: { candidateId: profile.id, jobId },
  });

  return NextResponse.json({ ok: true });
}
