export const dynamic = "force-dynamic";

import { requireResumeAccess, serveResume } from "@/lib/resumes";

type Params = { params: Promise<{ filename: string }> };

/** Sert un CV uniquement à son propriétaire ou au recruteur concerné. */
export async function GET(_request: Request, { params }: Params) {
  const { filename } = await params;
  const resumeUrl = `/api/uploads/${filename}`;
  const access = await requireResumeAccess(resumeUrl);
  if (access.error) return access.error;
  return serveResume(resumeUrl);
}
