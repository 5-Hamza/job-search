import { z } from "zod";
import { ApplicationStatus, ContractType, Role } from "@prisma/client";

export const registerSchema = z.object({
  name: z.string().min(2, "Le nom est requis"),
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "8 caractères minimum"),
  role: z.nativeEnum(Role),
  companyName: z.string().optional(),
});

export const jobSearchSchema = z.object({
  q: z.string().optional(),
  location: z.string().optional(),
  contractTypes: z.array(z.nativeEnum(ContractType)).optional(),
  salaryMin: z.coerce.number().int().optional(),
  salaryMax: z.coerce.number().int().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const jobCreateSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(20),
  location: z.string().min(2),
  contractType: z.nativeEnum(ContractType),
  salaryMin: z.coerce.number().int().optional().nullable(),
  salaryMax: z.coerce.number().int().optional().nullable(),
  keywords: z.array(z.string()).default([]),
  remote: z.boolean().optional().default(false),
});

export const applicationStatusSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
});

const emptyToNull = (value: unknown) => (value === "" ? null : value);

export const alertSchema = z.object({
  name: z.string().min(2),
  keyword: z.preprocess(emptyToNull, z.string().optional().nullable()),
  location: z.preprocess(emptyToNull, z.string().optional().nullable()),
  contractType: z.preprocess(
    emptyToNull,
    z.nativeEnum(ContractType).optional().nullable(),
  ),
  salaryMin: z.preprocess(emptyToNull, z.coerce.number().int().optional().nullable()),
  salaryMax: z.preprocess(emptyToNull, z.coerce.number().int().optional().nullable()),
});

export const companySchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  website: z.string().url().optional().or(z.literal("")).nullable(),
  location: z.string().optional().nullable(),
  industry: z.string().optional().nullable(),
  size: z.string().optional().nullable(),
});

export const candidateProfileSchema = z.object({
  headline: z.string().optional().nullable(),
  bio: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  skills: z.array(z.string()).default([]),
  phone: z.string().optional().nullable(),
});
