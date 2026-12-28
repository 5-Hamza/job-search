import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Fusionne les classes Tailwind en évitant les conflits. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formate une fourchette de salaire annuelle en euros. */
export function formatSalary(min?: number | null, max?: number | null) {
  const fmt = (n: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(n);

  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `À partir de ${fmt(min)}`;
  if (max) return `Jusqu'à ${fmt(max)}`;
  return "Salaire non précisé";
}

/** Formate une date en français. */
export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

/** Génère un slug URL à partir d'un titre. */
export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 80);
}

export const CONTRACT_LABELS: Record<string, string> = {
  CDI: "CDI",
  CDD: "CDD",
  STAGE: "Stage",
  ALTERNANCE: "Alternance",
  FREELANCE: "Freelance",
  INTERIM: "Intérim",
};

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "Envoyée",
  REVIEWING: "En cours d'examen",
  INTERVIEW: "Entretien",
  OFFER: "Offre reçue",
  REJECTED: "Refusée",
  HIRED: "Embauché",
};
