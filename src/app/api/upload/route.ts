export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { isUploadThingEnabled, saveLocalResume } from "@/lib/storage";

/** Upload de CV : local si UploadThing n'est pas configuré. */
export async function POST(request: Request) {
  const session = await requireRole(Role.CANDIDATE);
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  if (isUploadThingEnabled()) {
    return NextResponse.json(
      {
        error:
          "UploadThing est configuré : utilisez le endpoint /api/uploadthing côté client.",
      },
      { status: 400 },
    );
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }

  try {
    const url = await saveLocalResume(file);
    return NextResponse.json({ url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
