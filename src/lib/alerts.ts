import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/escape-html";
import { Job } from "@prisma/client";

/** Vérifie si une offre correspond à une alerte enregistrée. */
export function jobMatchesAlert(
  job: Pick<
    Job,
    "title" | "description" | "location" | "contractType" | "salaryMin" | "salaryMax" | "keywords"
  >,
  alert: {
    keyword: string | null;
    location: string | null;
    contractType: Job["contractType"] | null;
    salaryMin: number | null;
    salaryMax: number | null;
  },
) {
  if (alert.keyword) {
    const haystack = `${job.title} ${job.description} ${job.keywords.join(" ")}`.toLowerCase();
    if (!haystack.includes(alert.keyword.toLowerCase())) return false;
  }
  if (
    alert.location &&
    !job.location.toLowerCase().includes(alert.location.toLowerCase())
  ) {
    return false;
  }
  if (alert.contractType && job.contractType !== alert.contractType) return false;
  if (alert.salaryMin && (job.salaryMax ?? 0) < alert.salaryMin) return false;
  if (alert.salaryMax && (job.salaryMin ?? Number.MAX_SAFE_INTEGER) > alert.salaryMax) {
    return false;
  }
  return true;
}

/** Notifie les candidats dont une alerte correspond à la nouvelle offre. */
export async function notifyMatchingAlerts(job: Job & { company: { name: string } }) {
  const alerts = await prisma.jobAlert.findMany({
    where: { isActive: true },
    include: {
      candidate: { include: { user: true } },
    },
  });

  for (const alert of alerts) {
    if (!jobMatchesAlert(job, alert)) continue;

    const candidateName = escapeHtml(alert.candidate.user.name ?? "");
    const alertName = escapeHtml(alert.name);
    const jobTitle = escapeHtml(job.title);
    const companyName = escapeHtml(job.company.name);
    const jobLocation = escapeHtml(job.location);

    await sendEmail({
      to: alert.candidate.user.email,
      subject: `Nouvelle offre : ${job.title.replace(/[\r\n]+/g, " ")}`,
      html: `<p>Bonjour ${candidateName},</p>
        <p>Une nouvelle offre correspond à votre alerte <strong>${alertName}</strong> :</p>
        <p><strong>${jobTitle}</strong> — ${companyName} — ${jobLocation}</p>`,
    });

    await prisma.jobAlert.update({
      where: { id: alert.id },
      data: { lastSentAt: new Date() },
    });
  }
}
