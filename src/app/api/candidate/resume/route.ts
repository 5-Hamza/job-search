export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serveResume } from "@/lib/resumes";

/** Sert le CV du candidat connecté. */
export async function GET() {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile?.resumeUrl) {
    return NextResponse.json({ error: "CV introuvable" }, { status: 404 });
  }

  return serveResume(profile.resumeUrl);
}
