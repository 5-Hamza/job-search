export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Candidatures envoyées par le candidat connecté. */
export async function GET() {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });
  }

  const applications = await prisma.application.findMany({
    where: { candidateId: profile.id },
    include: { job: { include: { company: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    applications.map((application) => ({
      ...application,
      resumeUrl: `/api/resumes/${application.id}`,
    })),
  );
}
