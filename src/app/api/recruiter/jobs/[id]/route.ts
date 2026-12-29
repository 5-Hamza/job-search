export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jobCreateSchema } from "@/lib/validations";

type Params = { params: Promise<{ id: string }> };

async function getOwnedJob(jobId: string, userId: string) {
  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId },
  });
  if (!recruiter) return null;
  return prisma.job.findFirst({
    where: { id: jobId, companyId: recruiter.companyId },
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const session = await requireRole(Role.RECRUITER);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const job = await getOwnedJob(id, session.user.id);
  if (!job) {
    return NextResponse.json({ error: "Offre introuvable" }, { status: 404 });
  }

  const body = await request.json();
  if (typeof body.isActive === "boolean" && Object.keys(body).length === 1) {
    const updated = await prisma.job.update({
      where: { id: job.id },
      data: { isActive: body.isActive },
    });
    return NextResponse.json(updated);
  }

  const parsed = jobCreateSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Offre invalide" }, { status: 400 });
  }

  const updated = await prisma.job.update({
    where: { id: job.id },
    data: parsed.data,
  });
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await requireRole(Role.RECRUITER);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const job = await getOwnedJob(id, session.user.id);
  if (!job) {
    return NextResponse.json({ error: "Offre introuvable" }, { status: 404 });
  }

  await prisma.job.delete({ where: { id: job.id } });
  return NextResponse.json({ ok: true });
}
