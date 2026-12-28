import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const LOCAL_DIR = path.join(process.cwd(), "storage", "uploads");
export const MAX_RESUME_BYTES = 4 * 1024 * 1024;

export function isUploadThingEnabled() {
  return Boolean(process.env.UPLOADTHING_TOKEN);
}

export function assertResumeFile(file: File) {
  const name = file.name.toLowerCase();
  const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
  if (!isPdf) {
    throw new Error("Le CV doit être un fichier PDF");
  }
  if (file.size <= 0 || file.size > MAX_RESUME_BYTES) {
    throw new Error("Le CV doit faire au plus 4 Mo");
  }
}

/**
 * Stockage local des CV lorsque UploadThing n'est pas configuré.
 * Alternative S3 : voir le README (variables AWS_*).
 */
export async function saveLocalResume(file: File) {
  assertResumeFile(file);
  await mkdir(LOCAL_DIR, { recursive: true });

  const safeName = `${randomUUID()}.pdf`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(LOCAL_DIR, safeName), buffer);

  return `/api/uploads/${safeName}`;
}

export function localResumePath(filename: string) {
  // Empêche la traversée de répertoire.
  const safe = path.basename(filename);
  if (!/^[0-9a-f-]{36}\.pdf$/i.test(safe)) {
    throw new Error("Nom de fichier invalide");
  }
  return path.join(LOCAL_DIR, safe);
}

export function uploadThingRef(fileKey: string) {
  return `uploadthing:${fileKey}`;
}

export function parseUploadThingKey(resumeUrl: string) {
  if (resumeUrl.startsWith("uploadthing:")) {
    const key = resumeUrl.slice("uploadthing:".length).trim();
    return key || null;
  }

  // Anciennes URLs CDN publiques : on n'extrait que la clé, jamais l'URL.
  try {
    const parsed = new URL(resumeUrl);
    const host = parsed.hostname.toLowerCase();
    const isUploadThingHost =
      host === "utfs.io" ||
      host === "ufs.sh" ||
      host.endsWith(".ufs.sh") ||
      host === "uploadthing.com" ||
      host.endsWith(".uploadthing.com");
    if (!isUploadThingHost) return null;
    const match = parsed.pathname.match(/\/f\/([^/]+)$/);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}
