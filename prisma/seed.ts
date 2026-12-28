import { ApplicationStatus, ContractType, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Demo1234!", 10);

  // Seed idempotent : ne pas écraser les données déjà présentes en production.
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log("Seed ignoré : des utilisateurs existent déjà.");
    return;
  }

  const candidate = await prisma.user.create({
    data: {
      name: "Camille Martin",
      email: "candidat@demo.local",
      passwordHash,
      role: Role.CANDIDATE,
      candidateProfile: {
        create: {
          headline: "Développeuse full-stack React / Node",
          bio: "5 ans d'expérience en produits web, TypeScript et PostgreSQL.",
          location: "Paris",
          skills: ["react", "typescript", "node", "postgresql", "prisma"],
          phone: "0600000001",
          resumeUrl: "/demo/cv-camille.pdf",
        },
      },
    },
    include: { candidateProfile: true },
  });

  const recruiter = await prisma.user.create({
    data: {
      name: "Alex Bernard",
      email: "recruteur@demo.local",
      passwordHash,
      role: Role.RECRUITER,
    },
  });

  const companies = await Promise.all([
    prisma.company.create({
      data: {
        name: "Northwind Labs",
        slug: "northwind-labs",
        description:
          "Studio produit qui conçoit des outils SaaS pour les équipes RH et finance.",
        website: "https://northwind.example",
        location: "Paris",
        industry: "SaaS",
        size: "51-200",
      },
    }),
    prisma.company.create({
      data: {
        name: "Atelier Helios",
        slug: "atelier-helios",
        description:
          "Agence digitale spécialisée dans les expériences e-commerce et le design system.",
        website: "https://helios.example",
        location: "Lyon",
        industry: "Agence",
        size: "11-50",
      },
    }),
    prisma.company.create({
      data: {
        name: "Meridian Santé",
        slug: "meridian-sante",
        description:
          "Éditeur de logiciels médicaux, interopérabilité et parcours patient.",
        website: "https://meridian.example",
        location: "Nantes",
        industry: "Santé",
        size: "201-500",
      },
    }),
  ]);

  await prisma.recruiterProfile.create({
    data: {
      userId: recruiter.id,
      companyId: companies[0].id,
      jobTitle: "Talent Acquisition",
    },
  });

  const jobsData = [
    {
      title: "Développeur Full-Stack TypeScript",
      companyId: companies[0].id,
      location: "Paris",
      contractType: ContractType.CDI,
      salaryMin: 48000,
      salaryMax: 62000,
      keywords: ["typescript", "react", "node", "postgresql"],
      remote: true,
      description:
        "Vous concevez des fonctionnalités produit de bout en bout, de l'API Prisma jusqu'à l'interface React. Stack TypeScript, Next.js et PostgreSQL.",
    },
    {
      title: "Product Designer",
      companyId: companies[0].id,
      location: "Paris",
      contractType: ContractType.CDI,
      salaryMin: 45000,
      salaryMax: 58000,
      keywords: ["figma", "design system", "ux"],
      remote: true,
      description:
        "Vous faites évoluer le design system et les parcours candidats / recruteurs, en collaboration étroite avec l'équipe engineering.",
    },
    {
      title: "Ingénieur Data Junior",
      companyId: companies[0].id,
      location: "Paris",
      contractType: ContractType.CDD,
      salaryMin: 38000,
      salaryMax: 45000,
      keywords: ["python", "sql", "etl"],
      remote: false,
      description:
        "CDD de 12 mois pour industrialiser les pipelines analytics et fiabiliser les tableaux de bord internes.",
    },
    {
      title: "Développeur Front-End React",
      companyId: companies[1].id,
      location: "Lyon",
      contractType: ContractType.CDI,
      salaryMin: 42000,
      salaryMax: 52000,
      keywords: ["react", "css", "accessibilite"],
      remote: false,
      description:
        "Intégration d'interfaces e-commerce exigeantes, performance et accessibilité. Revue de code et pairing réguliers.",
    },
    {
      title: "Chef de projet digital",
      companyId: companies[1].id,
      location: "Lyon",
      contractType: ContractType.CDI,
      salaryMin: 40000,
      salaryMax: 50000,
      keywords: ["gestion de projet", "agile", "client"],
      remote: false,
      description:
        "Pilotage de projets clients, coordination design / développement et suivi budgétaire.",
    },
    {
      title: "Stage UX Research",
      companyId: companies[1].id,
      location: "Lyon",
      contractType: ContractType.STAGE,
      salaryMin: 12000,
      salaryMax: 15000,
      keywords: ["ux", "recherche", "entretiens"],
      remote: false,
      description:
        "Stage de 6 mois : entretiens utilisateurs, synthèses et recommandations produit.",
    },
    {
      title: "Développeur Backend Node.js",
      companyId: companies[2].id,
      location: "Nantes",
      contractType: ContractType.CDI,
      salaryMin: 46000,
      salaryMax: 60000,
      keywords: ["node", "postgresql", "api", "securite"],
      remote: true,
      description:
        "Conception d'API FHIR et services d'interopérabilité. Qualité, tests et observabilité au centre.",
    },
    {
      title: "Alternance Support Applicatif",
      companyId: companies[2].id,
      location: "Nantes",
      contractType: ContractType.ALTERNANCE,
      salaryMin: 18000,
      salaryMax: 22000,
      keywords: ["support", "sql", "sante"],
      remote: false,
      description:
        "Alternance : assistance aux établissements de santé, diagnostic d'incidents et documentation.",
    },
    {
      title: "Freelance DevOps",
      companyId: companies[0].id,
      location: "Remote",
      contractType: ContractType.FREELANCE,
      salaryMin: 500,
      salaryMax: 650,
      keywords: ["aws", "docker", "ci"],
      remote: true,
      description:
        "Mission de 4 mois : durcir la CI, observabilité et coûts d'infrastructure. TJM indiqué en salaire min/max.",
    },
    {
      title: "Chargé de recrutement IT",
      companyId: companies[2].id,
      location: "Nantes",
      contractType: ContractType.INTERIM,
      salaryMin: 32000,
      salaryMax: 38000,
      keywords: ["recrutement", "sourcing", "it"],
      remote: false,
      description:
        "Mission d'intérim pour renforcer l'équipe talent acquisition sur les profils engineering.",
    },
  ];

  const jobs = [];
  for (let index = 0; index < jobsData.length; index += 1) {
    const job = jobsData[index];
    const created = await prisma.job.create({
      data: {
        ...job,
        slug: `${job.title
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "")}-${index + 1}`,
        publishedAt: new Date(Date.now() - index * 86400000),
      },
    });
    jobs.push(created);
  }

  const profileId = candidate.candidateProfile!.id;

  await prisma.favorite.create({
    data: { candidateId: profileId, jobId: jobs[0].id },
  });

  await prisma.application.create({
    data: {
      jobId: jobs[0].id,
      candidateId: profileId,
      resumeUrl: "/demo/cv-camille.pdf",
      coverLetter: "Votre stack TypeScript correspond à mon parcours.",
      status: ApplicationStatus.REVIEWING,
    },
  });

  await prisma.application.create({
    data: {
      jobId: jobs[6].id,
      candidateId: profileId,
      resumeUrl: "/demo/cv-camille.pdf",
      status: ApplicationStatus.PENDING,
    },
  });

  await prisma.jobAlert.create({
    data: {
      candidateId: profileId,
      name: "Full-stack Paris",
      keyword: "typescript",
      location: "Paris",
      contractType: ContractType.CDI,
      salaryMin: 45000,
    },
  });

  console.log("Seed terminé.");
  console.log("Candidat : candidat@demo.local / Demo1234!");
  console.log("Recruteur : recruteur@demo.local / Demo1234!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
