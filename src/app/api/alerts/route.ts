export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { alertSchema } from "@/lib/validations";

async function getCandidate() {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) return null;
  return prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
}

export async function GET() {
  const profile = await getCandidate();
  if (!profile) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const alerts = await prisma.jobAlert.findMany({
    where: { candidateId: profile.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(alerts);
}

export async function POST(request: Request) {
  const profile = await getCandidate();
  if (!profile) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const parsed = alertSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Alerte invalide" }, { status: 400 });
  }

  const alert = await prisma.jobAlert.create({
    data: { ...parsed.data, candidateId: profile.id },
  });
  return NextResponse.json(alert, { status: 201 });
}
