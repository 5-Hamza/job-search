export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Candidatures reçues pour les offres de l'entreprise. */
export async function GET() {
  const session = await requireRole(Role.RECRUITER);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!recruiter) {
    return NextResponse.json({ error: "Profil recruteur manquant" }, { status: 404 });
  }

  const applications = await prisma.application.findMany({
    where: { job: { companyId: recruiter.companyId } },
    include: {
      job: true,
      candidate: { include: { user: { select: { name: true, email: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    applications.map((application) => ({
      ...application,
      resumeUrl: `/api/resumes/${application.id}`,
    })),
  );
}
