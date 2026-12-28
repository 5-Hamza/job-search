import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

const SETTING_KEY = "nextauth_secret";

/**
 * Retourne le secret NextAuth.
 * Priorité : NEXTAUTH_SECRET, sinon secret généré et persisté en base.
 */
export async function resolveAuthSecret() {
  const fromEnv = process.env.NEXTAUTH_SECRET?.trim();
  if (fromEnv) return fromEnv;

  // Pendant le build, la base peut ne pas encore être migrée.
  const building =
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build";

  try {
    const existing = await prisma.appSetting.findUnique({
      where: { key: SETTING_KEY },
    });
    if (existing?.value) return existing.value;

    const generated = randomBytes(32).toString("hex");
    const stored = await prisma.appSetting.upsert({
      where: { key: SETTING_KEY },
      update: {},
      create: { key: SETTING_KEY, value: generated },
    });
    return stored.value;
  } catch (error) {
    if (building) {
      return randomBytes(32).toString("hex");
    }
    throw error;
  }
}
