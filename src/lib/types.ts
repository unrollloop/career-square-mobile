export interface SessionUser {
  id: string;
  email: string;
  name: string;
  actorType: "CANDIDATE" | "VENDOR_MEMBER" | "ADMIN" | string;
  actorId: string | null;
  isAdmin: boolean;
  roleId?: string | null;
  roleKey?: string;
  permissions?: string[];
}

export interface JobSummary {
  id: string;
  slug: string;
  title: string;
  companyName: string;
  companySlug: string;
  companyVerified: boolean;
  location: string | null;
  workplaceType: string | null;
  employmentType: string | null;
  experienceMin: number | null;
  experienceMax: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryVisibility: string | null;
  skills: string[];
  publishedAt: string | null;
  isPremium: boolean;
  externalSourceName?: string | null;
}

export interface PublicJobsResponse {
  items: JobSummary[];
  totalCount: number;
  effectiveTotalCount: number;
  page: number;
  totalPages: number;
  limit: number;
  hasMore: boolean;
  isCapped: boolean;
  maxFreeLimit: number;
  upgradeRequired: boolean;
  upgradeMessage: string | null;
}

export interface JobDetail extends JobSummary {
  description: string;
  responsibilities: string | null;
  requirements: string | null;
  openings: number | null;
  applicationDeadline: string | null;
  applyType: "native" | "external" | "PLUS_REQUIRED" | string;
  externalApplyUrl: string | null;
  applyButtonLabel: string | null;
  isPlusRequired: boolean;
  isPlusUnlocked: boolean;
  company: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
    website: string | null;
    industry: string | null;
    size: string | null;
    description: string | null;
    verificationStatus: string;
  };
}

export interface SavedJobItem {
  savedAt: string;
  id: string;
  slug: string;
  title: string;
  companyName: string;
  location: string | null;
  workplaceType: string | null;
  publishedAt: string | null;
}

export interface ApplicationItem {
  id: string;
  status: string;
  jobId: string;
  jobTitle: string;
  jobSlug: string;
  createdAt: string;
  updatedAt: string;
  coverNote: string | null;
}

export interface PlanEntitlement {
  feature: string;
  limitType: string;
  limitValue: number | null;
}

export interface PricingPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  subjectType: "CANDIDATE" | "VENDOR";
  displayControls: string[];
  price: {
    amount: number;
    currency: string;
    billingInterval: number;
  } | null;
  entitlements: PlanEntitlement[];
}

export interface AccountUsageResponse {
  plan: {
    name: string;
    code: string;
    lifetime: boolean;
    expiresAt: string | null;
  } | null;
  usage: Array<{
    feature: string;
    used: number;
    limit: number | null;
    unlimited: boolean;
  }>;
}
