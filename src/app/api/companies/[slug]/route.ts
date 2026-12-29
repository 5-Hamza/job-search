export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ slug: string }> };

/** Profil d'une entreprise et ses offres actives. Session obligatoire. */
export async function GET(_request: Request, { params }: Params) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { slug } = await params;
  const company = await prisma.company.findUnique({
    where: { slug },
    include: {
      jobs: {
        where: { isActive: true },
        orderBy: { publishedAt: "desc" },
      },
    },
  });

  if (!company) {
    return NextResponse.json({ error: "Entreprise introuvable" }, { status: 404 });
  }

  return NextResponse.json(company);
}
