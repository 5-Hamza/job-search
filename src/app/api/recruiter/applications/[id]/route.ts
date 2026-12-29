export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { applicationStatusSchema } from "@/lib/validations";

type Params = { params: Promise<{ id: string }> };

/** Change le statut d'une candidature reçue. */
export async function PATCH(request: Request, { params }: Params) {
  const session = await requireRole(Role.RECRUITER);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const recruiter = await prisma.recruiterProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!recruiter) {
    return NextResponse.json({ error: "Profil recruteur manquant" }, { status: 404 });
  }

  const parsed = applicationStatusSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }

  const application = await prisma.application.findFirst({
    where: { id, job: { companyId: recruiter.companyId } },
  });
  if (!application) {
    return NextResponse.json({ error: "Candidature introuvable" }, { status: 404 });
  }

  const updated = await prisma.application.update({
    where: { id: application.id },
    data: { status: parsed.data.status },
  });

  return NextResponse.json(updated);
}
