import { z } from 'zod';

// Company Profile Schema
export const CompanyProfileSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  website: z.string().url().optional(),
  industry: z.string().optional(),
  size: z.enum(['startup', 'small', 'medium', 'large', 'enterprise']).optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    address: z.string().optional(),
  }).optional(),
  funding: z.object({
    stage: z.enum(['pre-seed', 'seed', 'series-a', 'series-b', 'series-c', 'ipo', 'acquired', 'unknown']).optional(),
    amount: z.string().optional(),
    lastRound: z.string().optional(),
    investors: z.array(z.string()).optional(),
  }).optional(),
  socialMedia: z.object({
    linkedin: z.string().url().optional(),
    twitter: z.string().url().optional(),
    facebook: z.string().url().optional(),
    instagram: z.string().url().optional(),
  }).optional(),
  keyProducts: z.array(z.string()).optional(),
  technologies: z.array(z.string()).optional(),
  competitors: z.array(z.string()).optional(),
  newsLinks: z.array(z.string().url()).optional(),
  lastUpdated: z.date().default(() => new Date()),
  researchNotes: z.string().optional(),
});

export type CompanyProfile = z.infer<typeof CompanyProfileSchema>;

// Contact Schema
export const ContactSchema = z.object({
  id: z.string().uuid().optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  fullName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  companyId: z.string().uuid().optional(),
  companyName: z.string().optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  seniority: z.enum(['entry', 'mid', 'senior', 'director', 'vp', 'svp', 'c-level', 'founder', 'unknown']).optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  socialMedia: z.object({
    linkedin: z.string().url().optional(),
    twitter: z.string().url().optional(),
    facebook: z.string().url().optional(),
    instagram: z.string().url().optional(),
    github: z.string().url().optional(),
  }).optional(),
  bio: z.string().optional(),
  expertise: z.array(z.string()).optional(),
  recentActivity: z.array(z.object({
    platform: z.string(),
    content: z.string(),
    date: z.string(),
    link: z.string().url().optional(),
  })).optional(),
  contactSource: z.enum(['linkedin', 'company-website', 'news', 'social-media', 'directory', 'other']).optional(),
  lastUpdated: z.date().default(() => new Date()),
  researchNotes: z.string().optional(),
});

export type Contact = z.infer<typeof ContactSchema>;

// Search Criteria Schema
export const SearchCriteriaSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, "Search criteria name is required"),
  description: z.string().optional(),
  
  // Company criteria
  companyFilters: z.object({
    industries: z.array(z.string()).optional(),
    companySize: z.array(z.enum(['startup', 'small', 'medium', 'large', 'enterprise'])).optional(),
    fundingStage: z.array(z.enum(['pre-seed', 'seed', 'series-a', 'series-b', 'series-c', 'ipo', 'acquired'])).optional(),
    locations: z.array(z.string()).optional(),
    technologies: z.array(z.string()).optional(),
    keywords: z.array(z.string()).optional(),
    excludeKeywords: z.array(z.string()).optional(),
  }).optional(),
  
  // Contact criteria  
  contactFilters: z.object({
    jobTitles: z.array(z.string()).optional(),
    departments: z.array(z.string()).optional(),
    seniority: z.array(z.enum(['entry', 'mid', 'senior', 'director', 'vp', 'svp', 'c-level', 'founder'])).optional(),
    locations: z.array(z.string()).optional(),
    keywords: z.array(z.string()).optional(),
    excludeKeywords: z.array(z.string()).optional(),
  }).optional(),
  
  // Search parameters
  maxResults: z.number().min(1).default(50),
  prioritizeRecent: z.boolean().default(true),
  includeStartups: z.boolean().default(true),
  
  createdAt: z.date().default(() => new Date()),
  lastUsed: z.date().optional(),
});

export type SearchCriteria = z.infer<typeof SearchCriteriaSchema>;

// Research Session Schema
export const ResearchSessionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, "Session name is required"),
  description: z.string().optional(),
  searchCriteria: SearchCriteriaSchema.optional(),
  companies: z.array(CompanyProfileSchema).default([]),
  contacts: z.array(ContactSchema).default([]),
  status: z.enum(['active', 'paused', 'completed', 'archived']).default('active'),
  progress: z.object({
    companiesFound: z.number().default(0),
    contactsFound: z.number().default(0),
    lastSearchDate: z.date().optional(),
    totalSearches: z.number().default(0),
  }).default({}),
  tags: z.array(z.string()).default([]),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
  notes: z.string().optional(),
});

export type ResearchSession = z.infer<typeof ResearchSessionSchema>;

// Agent Configuration Schema
export const AgentConfigSchema = z.object({
  model: z.enum(['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini', 'o3-mini', 'o4-mini', 'gpt-5-2025-08-07']).default('gpt-4o'),
  temperature: z.number().min(0).max(2).default(0.7),
  maxTokens: z.number().min(1).max(4096).default(2000),
  customPrompt: z.string().optional(),
  searchDepth: z.enum(['shallow', 'medium', 'deep']).default('medium'),
  maxSearchResults: z.number().min(1).max(20).default(10),
});

export type AgentConfig = z.infer<typeof AgentConfigSchema>;

// Agent Response Schemas
export const CompanyDiscoveryResponseSchema = z.object({
  companies: z.array(CompanyProfileSchema),
  searchSummary: z.object({
    totalFound: z.number(),
    searchTerms: z.array(z.string()),
    sources: z.array(z.string()),
    confidence: z.number().min(0).max(1),
  }),
  recommendations: z.array(z.string()).optional(),
});

export type CompanyDiscoveryResponse = z.infer<typeof CompanyDiscoveryResponseSchema>;

export const ContactFinderResponseSchema = z.object({
  contacts: z.array(ContactSchema),
  searchSummary: z.object({
    totalFound: z.number(),
    searchTerms: z.array(z.string()),
    sources: z.array(z.string()),
    confidence: z.number().min(0).max(1),
  }),
  recommendations: z.array(z.string()).optional(),
});

export type ContactFinderResponse = z.infer<typeof ContactFinderResponseSchema>;

// Error handling
export const ZebraHuntingErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  timestamp: z.date().default(() => new Date()),
});

export type ZebraHuntingError = z.infer<typeof ZebraHuntingErrorSchema>;
