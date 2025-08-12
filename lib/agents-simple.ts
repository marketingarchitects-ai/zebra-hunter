import { Agent, run, webSearchTool } from '@openai/agents';
import { z } from 'zod';

// Agent result types for proper type safety
interface AgentRunResult<T> {
  finalOutput: T;
}

// Type guard to safely extract agent results
function extractAgentResult<T>(result: unknown): T {
  if (typeof result === 'object' && result !== null && 'finalOutput' in result) {
    const agentResult = result as AgentRunResult<T>;
    return agentResult.finalOutput;
  }
  return result as T;
}

// Company Schema - simplified for structured output
// All fields required or nullable (not optional) for OpenAI API compatibility
export const CompanySchema = z.object({
  name: z.string(),
  website: z.string(),
  industry: z.string(),
  employeeCount: z.string().nullable(),
  location: z.string().nullable(),
  description: z.string().nullable(),
});

export type Company = z.infer<typeof CompanySchema>;

// Contact Schema - simplified for structured output
// All fields required or nullable (not optional) for OpenAI API compatibility
export const ContactSchema = z.object({
  name: z.string(),
  title: z.string(),
  company: z.string(),
  linkedin: z.string().nullable(),
  email: z.string().nullable(),  // Removed .email() validation for flexibility
});

export type Contact = z.infer<typeof ContactSchema>;

// Discovery Result Schema
export const DiscoveryResultSchema = z.object({
  companies: z.array(CompanySchema), // No limit on array size
});

// Contact Result Schema
export const ContactResultSchema = z.object({
  contacts: z.array(ContactSchema),
});

// Create company discovery agent
export function createDiscoveryAgent(instructions: string) {
  return new Agent({
    name: 'CompanyDiscoveryAgent',
    instructions,
    model: 'gpt-4o',
    tools: [webSearchTool({ searchContextSize: 'low' })],
    outputType: DiscoveryResultSchema,
  });
}

// Create contact finder agent
export function createContactAgent(instructions: string) {
  return new Agent({
    name: 'ContactFinderAgent',
    instructions,
    model: 'gpt-4o',
    tools: [webSearchTool({ searchContextSize: 'low' })],
    outputType: ContactResultSchema,
  });
}

// Discover companies based on prompt
export async function discoverCompanies(prompt: string) {
  // Just pass the prompt directly as instructions
  const agent = createDiscoveryAgent(prompt);
  
  try {
    // Run with a simple query since instructions contain everything
    const result = await run(
      agent,
      'Execute the search as instructed. Limit web searches and return at most 10 companies.',
      { maxTurns: 6 }
    );
    return extractAgentResult<{ companies: Company[] }>(result);
  } catch (error) {
    console.error('Error discovering companies:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
      prompt: prompt.substring(0, 200) + '...'
    });
    throw new Error(
      error instanceof Error 
        ? `Company discovery failed: ${error.message}` 
        : 'Company discovery failed due to unknown error'
    );
  }
}

// Find contacts at specific companies
export async function findContacts(
  companyNames: string[],
  prompt: string
) {
  // Process companies in parallel for better performance
  const contactPromises = companyNames.map(async (companyName) => {
    // Create agent with user's exact prompt plus company name
    const fullPrompt = `${prompt}

Company: ${companyName}`;
    const agent = createContactAgent(fullPrompt);
    
    try {
      const result = await run(
        agent,
        'Execute the search as instructed. Return at most 4 contacts.',
        { maxTurns: 6 }
      );
      const output = extractAgentResult<{ contacts: Contact[] }>(result);
      return {
        companyName,
        contacts: output.contacts,
        success: true,
        error: null
      };
    } catch (error) {
      console.error(`Error finding contacts for ${companyName}:`, {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        timestamp: new Date().toISOString(),
        companyName
      });
      return {
        companyName,
        contacts: [],
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  });

  // Wait for all contact discovery requests to complete
  const results = await Promise.allSettled(contactPromises);
  
  const allContacts: Contact[] = [];
  const errors: string[] = [];
  
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      const { contacts, success, error, companyName } = result.value;
      if (success) {
        allContacts.push(...contacts);
      } else if (error) {
        errors.push(`${companyName}: ${error}`);
      }
    } else {
      const companyName = companyNames[index];
      errors.push(`${companyName}: Promise rejected - ${result.reason}`);
    }
  });

  // Log summary of parallel processing results
  console.log(`Contact discovery completed:`, {
    totalCompanies: companyNames.length,
    successfulCompanies: companyNames.length - errors.length,
    totalContacts: allContacts.length,
    errors: errors.length > 0 ? errors : undefined
  });

  return { contacts: allContacts };
}