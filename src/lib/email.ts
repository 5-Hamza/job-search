import { Resend } from "resend";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
};

/**
 * Envoie un email via Resend.
 * Si RESEND_API_KEY est absent, l'envoi est journalisé et l'app continue.
 */
export async function sendEmail({ to, subject, html }: SendEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "JobSearch <noreply@example.com>";

  if (!apiKey) {
    console.info("[email] RESEND_API_KEY absent — envoi simulé", {
      to,
      subject,
      from,
    });
    return { simulated: true as const };
  }

  const resend = new Resend(apiKey);
  const result = await resend.emails.send({ from, to, subject, html });

  if (result.error) {
    console.error("[email] Échec Resend", result.error);
    // On ne fait pas échouer le flux métier si l'email ne part pas.
    return { simulated: false as const, error: result.error.message };
  }

  return { simulated: false as const, id: result.data?.id };
}
