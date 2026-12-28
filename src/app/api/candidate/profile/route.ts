export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { candidateProfileSchema } from "@/lib/validations";

export async function GET() {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    include: { user: { select: { name: true, email: true } } },
  });

  return NextResponse.json(
    profile
      ? {
          ...profile,
          resumeUrl: profile.resumeUrl ? "/api/candidate/resume" : null,
        }
      : null,
  );
}

export async function PUT(request: Request) {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const parsed = candidateProfileSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Profil invalide" }, { status: 400 });
  }

  const profile = await prisma.candidateProfile.update({
    where: { userId: session.user.id },
    data: parsed.data,
  });

  return NextResponse.json({
    ...profile,
    resumeUrl: profile.resumeUrl ? "/api/candidate/resume" : null,
  });
}
