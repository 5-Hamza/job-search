export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveLocalResume } from "@/lib/storage";

type Params = { params: Promise<{ id: string }> };

/** Candidature en un clic, avec CV existant ou upload. */
export async function POST(request: Request, { params }: Params) {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    return NextResponse.json({ error: "Profil candidat manquant" }, { status: 400 });
  }

  const job = await prisma.job.findFirst({
    where: { OR: [{ id }, { slug: id }], isActive: true },
  });
  if (!job) {
    return NextResponse.json({ error: "Offre introuvable" }, { status: 404 });
  }

  const existing = await prisma.application.findUnique({
    where: { jobId_candidateId: { jobId: job.id, candidateId: profile.id } },
  });
  if (existing) {
    return NextResponse.json({ error: "Vous avez déjà postulé" }, { status: 409 });
  }

  const form = await request.formData();
  const coverLetter = String(form.get("coverLetter") ?? "") || null;
  const file = form.get("resume");

  // On n'accepte que le CV déjà lié au profil, jamais une URL fournie par le client.
  let resumeUrl = profile.resumeUrl;

  if (file instanceof File && file.size > 0) {
    try {
      resumeUrl = await saveLocalResume(file);
    } catch (error) {
      const message = error instanceof Error ? error.message : "CV invalide";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    await prisma.candidateProfile.update({
      where: { id: profile.id },
      data: { resumeUrl },
    });
  }

  if (!resumeUrl) {
    return NextResponse.json(
      { error: "Un CV est requis pour postuler" },
      { status: 400 },
    );
  }

  const application = await prisma.application.create({
    data: {
      jobId: job.id,
      candidateId: profile.id,
      coverLetter,
      resumeUrl,
    },
  });

  return NextResponse.json(
    { ...application, resumeUrl: `/api/resumes/${application.id}` },
    { status: 201 },
  );
}
