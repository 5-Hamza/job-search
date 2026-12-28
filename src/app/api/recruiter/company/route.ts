export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { companySchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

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
  return NextResponse.json(recruiter.company);
}

export async function PUT(request: Request) {
  const recruiter = await getRecruiter();
  if (!recruiter) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const parsed = companySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Profil entreprise invalide" }, { status: 400 });
  }

  const company = await prisma.company.update({
    where: { id: recruiter.companyId },
    data: {
      ...parsed.data,
      website: parsed.data.website || null,
      slug: slugify(parsed.data.name) || recruiter.company.slug,
    },
  });

  return NextResponse.json(company);
}
