import { Agent, run, webSearchTool } from '@openai/agents';
import { z } from 'zod';

// Company Schema - all fields required for structured output
export const CompanySchema = z.object({
  name: z.string(),
  website: z.string(),
  industry: z.string(),
  employeeCount: z.string(),
  location: z.string(),
  description: z.string(),
});

export type Company = z.infer<typeof CompanySchema>;

// Contact Schema - all fields required for structured output
export const ContactSchema = z.object({
  name: z.string(),
  title: z.string(),
  company: z.string(),
  linkedin: z.string(),
  email: z.string(),
});

export type Contact = z.infer<typeof ContactSchema>;

// Discovery Result Schema
export const DiscoveryResultSchema = z.object({
  companies: z.array(CompanySchema),
});

// Contact Result Schema
export const ContactResultSchema = z.object({
  contacts: z.array(ContactSchema),
});

// Create company discovery agent
export function createDiscoveryAgent(customPrompt?: string) {
  const defaultPrompt = `You are a company discovery specialist. Search for companies matching the given criteria.
Focus on finding growth-stage B2B companies with 50-500 employees.
Return a list of companies with their details.`;

  return new Agent({
    name: 'CompanyDiscoveryAgent',
    instructions: customPrompt || defaultPrompt,
    model: 'gpt-4o',
    tools: [webSearchTool()],
    outputType: DiscoveryResultSchema,
  });
}

// Create contact finder agent
export function createContactAgent(customPrompt?: string) {
  const defaultPrompt = `You are a contact discovery specialist. Find 2-4 key decision makers at the given company.
Focus on: Marketing Directors, VPs of Marketing, CMOs, Growth Leaders.
Include LinkedIn profiles when available.`;

  return new Agent({
    name: 'ContactFinderAgent',
    instructions: customPrompt || defaultPrompt,
    model: 'gpt-4o',
    tools: [webSearchTool()],
    outputType: ContactResultSchema,
  });
}

// Discover companies based on criteria
export async function discoverCompanies(
  criteria: {
    industries?: string[];
    technologies?: string[];
    companySize?: string;
    locations?: string[];
  },
  customPrompt?: string
) {
  const agent = createDiscoveryAgent(customPrompt);
  
  const searchQuery = `Find companies that match these criteria:
- Industries: ${criteria.industries?.join(', ') || 'any'}
- Technologies: ${criteria.technologies?.join(', ') || 'any'}
- Company Size: ${criteria.companySize || '50-500 employees'}
- Locations: ${criteria.locations?.join(', ') || 'any'}`;

  try {
    const result = await run(agent, searchQuery);
    return result.finalOutput as { companies: Company[] };
  } catch (error) {
    console.error('Error discovering companies:', error);
    return { companies: [] };
  }
}

// Find contacts at specific companies
export async function findContacts(
  companyNames: string[],
  customPrompt?: string
) {
  const agent = createContactAgent(customPrompt);
  const allContacts: Contact[] = [];

  for (const companyName of companyNames) {
    const searchQuery = `Find 2-4 key decision makers (Marketing/Growth leadership) at ${companyName}`;
    
    try {
      const result = await run(agent, searchQuery);
      const output = result.finalOutput as { contacts: Contact[] };
      allContacts.push(...output.contacts);
    } catch (error) {
      console.error(`Error finding contacts for ${companyName}:`, error);
    }
  }

  return { contacts: allContacts };
}