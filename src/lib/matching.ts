/**
 * Score de matching basique entre le profil candidat et une offre.
 * Compare les compétences / mots-clés du profil avec le titre, la description
 * et les mots-clés de l'offre. Retourne un pourcentage entre 0 et 100.
 */
export function computeMatchScore(
  candidateKeywords: string[],
  job: { title: string; description: string; keywords: string[] },
): number {
  const profileTokens = tokenize(candidateKeywords.join(" "));
  if (profileTokens.size === 0) return 0;

  const jobTokens = tokenize(
    [job.title, job.description, job.keywords.join(" ")].join(" "),
  );

  let hits = 0;
  Array.from(profileTokens).forEach((token) => {
    if (jobTokens.has(token)) hits += 1;
  });

  return Math.round((hits / profileTokens.size) * 100);
}

function tokenize(value: string): Set<string> {
  return new Set(
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .split(/[^a-z0-9+#]+/)
      .filter((token) => token.length > 1),
  );
}
