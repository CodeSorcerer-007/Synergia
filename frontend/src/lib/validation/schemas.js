import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid http:// or https:// URL' }
  );

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128, 'Password must be 128 characters or fewer'),
  termsAccepted: z.literal(true, {
    error: 'You must accept the platform terms and conduct policy.',
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const recoverSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  recoveryCode: z.string().trim().min(6, 'Enter your recovery code'),
  newPassword: z.string().min(10, 'New password must be at least 10 characters').max(128),
});

export const organizationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required').max(160),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .max(100)
    .regex(/^[a-z0-9][a-z0-9-]*$/, 'Use lowercase letters, numbers, and hyphens only'),
  orgType: z.enum(['NONPROFIT', 'STARTUP', 'UNIVERSITY', 'CIVIC', 'COMMUNITY', 'ENTERPRISE']),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(4000),
  website: safeHttpUrl.optional().or(z.literal('')),
  visibility: z.enum(['PUBLIC', 'MEMBERS_ONLY', 'PRIVATE']).default('PUBLIC'),
});

export const challengeSchema = z.object({
  organizationId: z.guid('Select an organization'),
  categorySlug: z.string().min(1, 'Select a category'),
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(400),
  problemStatement: z
    .string()
    .trim()
    .min(20, 'Problem statement must be at least 20 characters')
    .max(10000),
  backgroundContext: z.string().trim().max(8000).optional().or(z.literal('')),
  desiredOutcome: z.string().trim().min(10, 'Desired outcome is required').max(6000),
  constraintsText: z.string().trim().max(6000).optional().or(z.literal('')),
  expectedDeliverables: z.string().trim().min(10, 'Expected deliverables are required').max(6000),
  eligibilityRequirements: z.string().trim().max(4000).optional().or(z.literal('')),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  participationMode: z.enum(['SOLO', 'TEAM', 'EITHER']),
  visibility: z.enum(['PUBLIC', 'ORGANIZATION', 'INVITE_ONLY']).default('PUBLIC'),
  blindEvaluation: z.boolean(),
  allowResubmission: z.boolean().default(true),
  maxTeamSize: z.coerce.number().int().min(1).max(20),
  maxParticipants: z.coerce.number().int().min(1).max(500),
  rewardDescription: z.string().trim().max(500).optional().or(z.literal('')),
  rewardCurrency: z.string().trim().max(12).optional().or(z.literal('')),
  rewardAmount: z.string().trim().optional().or(z.literal('')),
  dueAt: z.string().optional().or(z.literal('')),
});

export const applicationSchema = z.object({
  motivation: z
    .string()
    .trim()
    .min(20, 'Share at least 20 characters on your motivation')
    .max(5000),
  relevantExperience: z.string().trim().max(4000).optional().or(z.literal('')),
  proposedContribution: z
    .string()
    .trim()
    .min(10, 'Outline what you plan to build or contribute')
    .max(4000),
  availabilityNote: z.string().trim().min(3, 'Share your weekly availability').max(300),
  portfolioLinksText: z.string().trim().max(1000).optional().or(z.literal('')),
});
