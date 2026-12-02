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
    errorMap: () => ({ message: 'You must accept the platform terms and conduct policy.' }),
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

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(10, 'New password must be at least 10 characters').max(128),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name is required').max(120),
  headline: z.string().trim().max(180).optional().or(z.literal('')),
  biography: z.string().trim().max(4000).optional().or(z.literal('')),
  availability: z.enum(['AVAILABLE', 'LIMITED', 'UNAVAILABLE']),
  weeklyHours: z.coerce.number().int().min(0).max(80),
  timezone: z.string().trim().min(1, 'Timezone is required').max(64),
  location: z.string().trim().max(120).optional().or(z.literal('')),
  experienceLevel: z.enum(['ENTRY', 'INTERMEDIATE', 'SENIOR', 'PRINCIPAL']),
  visibility: z.enum(['PUBLIC', 'MEMBERS_ONLY', 'PRIVATE']),
  showAvailability: z.boolean(),
  showLinks: z.boolean(),
  matchingOptOut: z.boolean(),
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

export const challengeCriterionSchema = z.object({
  name: z.string().trim().min(2, 'Criterion name required').max(120),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  maxScore: z.coerce.number().int().min(1).max(100),
  weightPercent: z.coerce.number().int().min(1).max(100),
});

export const challengeSchema = z.object({
  organizationId: z.string().uuid('Select an organization'),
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

export const teamSchema = z.object({
  challengeId: z.string().uuid('Challenge is required'),
  name: z.string().trim().min(2, 'Team name is required').max(120),
  description: z.string().trim().max(600).optional().or(z.literal('')),
  responsibilities: z.string().trim().max(300).optional().or(z.literal('')),
});

export const milestoneSchema = z.object({
  title: z.string().trim().min(2, 'Milestone title is required').max(160),
  description: z.string().trim().max(3000).optional().or(z.literal('')),
  dueDate: z.string().optional().or(z.literal('')),
});

export const taskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(200),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  milestoneId: z.string().optional().or(z.literal('')),
  assigneeId: z.string().optional().or(z.literal('')),
  dueDate: z.string().optional().or(z.literal('')),
});

export const researchSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(200),
  sourceType: z.enum(['ARTICLE', 'PAPER', 'DATASET', 'REPO', 'INTERVIEW', 'STANDARD', 'DOCUMENT']),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(3000),
  url: safeHttpUrl.optional().or(z.literal('')),
  notes: z.string().trim().max(5000).optional().or(z.literal('')),
});

export const decisionSchema = z.object({
  title: z.string().trim().min(3, 'Decision title is required').max(200),
  context: z.string().trim().min(5, 'Context is required').max(4000),
  alternativesConsidered: z.string().trim().min(3, 'List alternatives considered').max(4000),
  decisionText: z.string().trim().min(5, 'Record chosen decision').max(4000),
  consequences: z.string().trim().min(5, 'Explain expected consequences').max(4000),
  status: z.enum(['PROPOSED', 'ACCEPTED']).default('ACCEPTED'),
});

export const submissionSchema = z.object({
  title: z.string().trim().min(3, 'Submission title is required').max(200),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(6000),
  demoUrl: safeHttpUrl.optional().or(z.literal('')),
  repoUrl: safeHttpUrl.optional().or(z.literal('')),
});

export const solutionSchema = z.object({
  title: z.string().trim().min(4, 'Solution title is required').max(200),
  outcomeSummary: z.string().trim().min(20, 'Outcome summary is required').max(6000),
  validationNotes: z.string().trim().max(4000).optional().or(z.literal('')),
  lessonsLearned: z.string().trim().max(4000).optional().or(z.literal('')),
  futureWork: z.string().trim().max(4000).optional().or(z.literal('')),
  demoUrl: safeHttpUrl.optional().or(z.literal('')),
  visibility: z.enum(['PUBLIC', 'ORGANIZATION', 'PRIVATE']),
});

export const impactMetricSchema = z.object({
  metricName: z.string().trim().min(2, 'Metric name is required').max(120),
  metricValue: z.string().trim().min(1, 'Metric value is required').max(80),
  unit: z.string().trim().min(1, 'Unit is required').max(48),
  baselineValue: z.string().trim().max(80).optional().or(z.literal('')),
  measurementMethod: z.string().trim().min(5, 'Measurement method is required').max(300),
  evidenceUrl: safeHttpUrl.optional().or(z.literal('')),
});

export const reportSchema = z.object({
  targetType: z.enum([
    'CHALLENGE',
    'ORGANIZATION',
    'PROFILE',
    'COMMENT',
    'SOLUTION',
    'CONTRIBUTION',
  ]),
  targetId: z.string().uuid('Target ID must be a valid UUID'),
  reason: z.string().trim().min(3, 'Provide a concise reason').max(120),
  details: z.string().trim().min(5, 'Provide specific details').max(3000),
});
