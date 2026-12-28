export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await requireRole(Role.RECRUITER);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId: session.user.id },
    include: { company: true },
  });
  if (!recruiter) {
    return NextResponse.json({ error: "Profil recruteur manquant" }, { status: 404 });
  }

  const [jobs, applications, pending] = await Promise.all([
    prisma.job.count({ where: { companyId: recruiter.companyId } }),
    prisma.application.count({
      where: { job: { companyId: recruiter.companyId } },
    }),
    prisma.application.count({
      where: { job: { companyId: recruiter.companyId }, status: "PENDING" },
    }),
  ]);

  return NextResponse.json({
    company: recruiter.company,
    stats: { jobs, applications, pending },
  });
}
