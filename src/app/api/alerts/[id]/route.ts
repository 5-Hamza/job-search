export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });
  }

  const body = (await request.json()) as { isActive?: boolean };
  const alert = await prisma.jobAlert.updateMany({
    where: { id, candidateId: profile.id },
    data: { isActive: Boolean(body.isActive) },
  });

  return NextResponse.json(alert);
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });
  }

  await prisma.jobAlert.deleteMany({
    where: { id, candidateId: profile.id },
  });

  return NextResponse.json({ ok: true });
}
