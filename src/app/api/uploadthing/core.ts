import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UTApi } from "uploadthing/server";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadThingRef } from "@/lib/storage";

const f = createUploadthing();

/** Routeur UploadThing pour les CV (PDF). La clé reste côté serveur. */
export const ourFileRouter = {
  resumeUploader: f({
    pdf: { maxFileSize: "4MB", maxFileCount: 1, acl: "private" },
  })
    .middleware(async () => {
      const session = await requireRole(Role.CANDIDATE);
      if (!session) throw new Error("Non autorisé");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const resumeRef = uploadThingRef(file.key);
      await prisma.candidateProfile.update({
        where: { userId: metadata.userId },
        data: { resumeUrl: resumeRef },
      });
      try {
        await new UTApi().updateACL(file.key, "private");
      } catch {
        // L'ACL privée peut déjà être appliquée par la config de route.
      }
      // Ne jamais renvoyer l'URL CDN au navigateur.
      return { uploadedBy: metadata.userId };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
