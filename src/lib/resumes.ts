import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { UTApi } from "uploadthing/server";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  localResumePath,
  parseUploadThingKey,
} from "@/lib/storage";

const DEMO_RESUME_PDF = Buffer.from(
  `%PDF-1.1
1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj
2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj
3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 200] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >> >>endobj
4 0 obj<< /Length 68 >>stream
BT /F1 16 Tf 40 120 Td (CV de demonstration JobSearch) Tj ET
endstream
endobj
5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj
trailer<< /Root 1 0 R >>
%%EOF
`,
  "utf8",
);

function pdfResponse(data: Buffer) {
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="cv.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}

export async function canAccessResume(resumeUrl: string, userId: string, role: string) {
  if (role === "CANDIDATE") {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId },
    });
    if (!profile) return false;
    if (profile.resumeUrl === resumeUrl) return true;
    return Boolean(
      await prisma.application.findFirst({
        where: { candidateId: profile.id, resumeUrl },
      }),
    );
  }

  if (role === "RECRUITER") {
    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { userId },
    });
    if (!recruiter) return false;
    return Boolean(
      await prisma.application.findFirst({
        where: {
          resumeUrl,
          job: { companyId: recruiter.companyId },
        },
      }),
    );
  }

  return false;
}

export async function canAccessApplicationResume(
  application: {
    candidate: { userId: string };
    job: { companyId: string };
  },
  userId: string,
  role: string,
) {
  if (role === "CANDIDATE") {
    return application.candidate.userId === userId;
  }
  if (role === "RECRUITER") {
    const recruiter = await prisma.recruiterProfile.findUnique({
      where: { userId },
    });
    return recruiter?.companyId === application.job.companyId;
  }
  return false;
}

export async function serveResume(resumeUrl: string) {
  const uploadKey = parseUploadThingKey(resumeUrl);
  if (uploadKey) {
    if (!process.env.UPLOADTHING_TOKEN) {
      return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
    }
    const utapi = new UTApi();
    const signed = await utapi.generateSignedURL(uploadKey, { expiresIn: 60 });
    const remote = await fetch(signed.ufsUrl);
    if (!remote.ok) {
      return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
    }
    const data = Buffer.from(await remote.arrayBuffer());
    return pdfResponse(data);
  }

  if (resumeUrl.startsWith("/demo/")) {
    return pdfResponse(DEMO_RESUME_PDF);
  }

  if (!resumeUrl.startsWith("/api/uploads/")) {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }

  try {
    const filename = resumeUrl.slice("/api/uploads/".length);
    const data = await readFile(localResumePath(filename));
    return pdfResponse(data);
  } catch {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }
}

export async function requireResumeAccess(resumeUrl: string) {
  const session = await requireSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Non autorisé" }, { status: 401 }) };
  }
  const allowed = await canAccessResume(
    resumeUrl,
    session.user.id,
    session.user.role,
  );
  if (!allowed) {
    return { error: NextResponse.json({ error: "Accès refusé" }, { status: 403 }) };
  }
  return { session };
}
