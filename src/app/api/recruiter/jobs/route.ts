export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jobCreateSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import { notifyMatchingAlerts } from "@/lib/alerts";

async function getRecruiter() {
  const session = await requireRole(Role.RECRUITER);
  if (!session) return null;
  return prisma.recruiterProfile.findUnique({
    where: { userId: session.user.id },
    include: { company: true },
  });
}

export async function GET() {
  const recruiter = await getRecruiter();
  if (!recruiter) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const jobs = await prisma.job.findMany({
    where: { companyId: recruiter.companyId },
    include: { _count: { select: { applications: true } } },
    orderBy: { publishedAt: "desc" },
  });

  return NextResponse.json(jobs);
}

export async function POST(request: Request) {
  const recruiter = await getRecruiter();
  if (!recruiter) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const parsed = jobCreateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Offre invalide" },
      { status: 400 },
    );
  }

  const job = await prisma.job.create({
    data: {
      ...parsed.data,
      slug: `${slugify(parsed.data.title)}-${Date.now().toString(36)}`,
      companyId: recruiter.companyId,
    },
    include: { company: true },
  });

  await notifyMatchingAlerts(job);

  return NextResponse.json(job, { status: 201 });
}
