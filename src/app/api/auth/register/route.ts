export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

/** Inscription candidat ou recruteur. */
export async function POST(request: Request) {
  const body = await request.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
  }

  if (parsed.data.role === Role.RECRUITER && !parsed.data.companyName) {
    return NextResponse.json(
      { error: "Le nom de l'entreprise est requis pour un recruteur" },
      { status: 400 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash,
      role: parsed.data.role,
    },
  });

  if (parsed.data.role === Role.CANDIDATE) {
    await prisma.candidateProfile.create({
      data: { userId: user.id, skills: [] },
    });
  } else {
    const companyName = parsed.data.companyName as string;
    const company = await prisma.company.create({
      data: {
        name: companyName,
        slug: `${slugify(companyName)}-${user.id.slice(-6)}`,
      },
    });
    await prisma.recruiterProfile.create({
      data: { userId: user.id, companyId: company.id },
    });
  }

  return NextResponse.json({ id: user.id, email: user.email, role: user.role });
}
