import { Agent, webSearchTool, run } from '@openai/agents';
import { z } from 'zod';
import {
  SearchCriteriaSchema,
  CompanyProfileSchema,
  ContactSchema,
  CompanyDiscoveryResponseSchema,
  ContactFinderResponseSchema,
  AgentConfigSchema,
  type SearchCriteria,
  type CompanyProfile,
  type Contact,
  type CompanyDiscoveryResponse,
  type ContactFinderResponse,
  type AgentConfig,
} from './types';

// Default agent configurations
const DEFAULT_COMPANY_DISCOVERY_CONFIG: AgentConfig = {
  model: 'o4-mini',
  temperature: 0.3,
  maxTokens: 3000,
  searchDepth: 'medium',
  maxSearchResults: 10,
};

const DEFAULT_CONTACT_FINDER_CONFIG: AgentConfig = {
  model: 'gpt-4.1-mini',
  temperature: 0.2,
  maxTokens: 2000,
  searchDepth: 'medium',
  maxSearchResults: 8,
};

/**
 * Company Discovery Agent
 * Specializes in finding and researching companies based on search criteria
 */
export class CompanyDiscoveryAgent {
  private agent: Agent;
  private config: AgentConfig;

  constructor(config: Partial<AgentConfig> = {}) {
    this.config = { ...DEFAULT_COMPANY_DISCOVERY_CONFIG, ...config };
    
    const systemPrompt = this.config.customPrompt || `You are a specialized company discovery agent for "zebra hunting" - finding high-potential companies.

Your mission:
- Research companies based on provided search criteria
- Focus on finding innovative, fast-growing companies that match specific filters
- Extract comprehensive company information including funding, technology stack, key personnel
- Prioritize recent news and developments
- Identify potential acquisition targets or partnership opportunities

Research Approach:
- Use web search to find companies matching the criteria
- Cross-reference multiple sources for accuracy
- Focus on companies with recent funding, product launches, or significant news
- Look for technology companies, startups, and scale-ups
- Validate information across multiple sources

Output Requirements:
- Provide structured company profiles with all available information
- Include confidence scores and source citations
- Flag high-potential companies for further research
- Suggest related companies or competitors
- Note any red flags or concerns

Search Strategy:
- Start with broad industry/technology searches
- Narrow down with specific criteria
- Use funding databases, news sources, company directories
- Check social media and professional networks for recent activity`;

    this.agent = new Agent({
      name: 'CompanyDiscoveryAgent',
      instructions: systemPrompt,
      model: {
        type: 'openai:gpt-4o-mini',
        temperature: this.config.temperature,
        maxTokens: this.config.maxTokens,
      },
      tools: [webSearchTool()],
    });
  }

  /**
   * Discover companies based on search criteria
   */
  async discoverCompanies(
    searchCriteria: SearchCriteria,
    options: {
      maxResults?: number;
      includeCompetitors?: boolean;
      focusOnRecent?: boolean;
    } = {}
  ): Promise<CompanyDiscoveryResponse> {
    try {
      const { maxResults = this.config.maxSearchResults, includeCompetitors = true, focusOnRecent = true } = options;

      // Build search query from criteria
      const searchQuery = this.buildCompanySearchQuery(searchCriteria);
      
      const prompt = `Find companies matching these criteria:

Search Criteria:
${JSON.stringify(searchCriteria, null, 2)}

Requirements:
- Find up to ${maxResults} companies
- ${includeCompetitors ? 'Include competitors and similar companies' : 'Focus only on exact matches'}
- ${focusOnRecent ? 'Prioritize companies with recent news or funding' : 'Include established companies'}
- Provide comprehensive research for each company
- Extract structured data matching the CompanyProfile schema

Search Strategy:
1. Start with industry-specific searches: "${searchQuery.industry}"
2. Technology-focused searches: "${searchQuery.technology}"
3. Location-based searches: "${searchQuery.location}"
4. Funding and news searches: "${searchQuery.funding}"

For each company found, research:
- Basic information (name, description, website)
- Industry and business model
- Funding history and investors
- Key products/services
- Recent news and developments
- Social media presence
- Technology stack
- Key personnel (save for contact research)

Return the results in the specified CompanyDiscoveryResponse format with proper confidence scoring.`;

      const response = await run(this.agent, prompt);
      
      // Parse and validate the response
      const responseText = typeof response === 'string' ? response : response.text || String(response);
      const parsedResponse = this.parseCompanyDiscoveryResponse(responseText);
      return CompanyDiscoveryResponseSchema.parse(parsedResponse);
      
    } catch (error) {
      throw new Error(`Company discovery failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Research a specific company in detail
   */
  async researchCompany(companyName: string, website?: string): Promise<CompanyProfile> {
    try {
      const prompt = `Research the company "${companyName}" ${website ? `(website: ${website})` : ''} in detail.

Provide comprehensive research including:
- Company background and history
- Current business model and revenue streams
- Funding history and financial status
- Key products and services
- Technology stack and innovations
- Market position and competitors
- Recent news and developments
- Leadership team
- Growth trajectory and potential
- Social media presence
- Contact information

Focus on recent developments and verify information across multiple sources.
Return structured data matching the CompanyProfile schema.`;

      const response = await run(this.agent, prompt);
      const responseText = typeof response === 'string' ? response : response.text || String(response);
      const parsedCompany = this.parseCompanyProfile(responseText);
      return CompanyProfileSchema.parse(parsedCompany);
      
    } catch (error) {
      throw new Error(`Company research failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private buildCompanySearchQuery(criteria: SearchCriteria) {
    const { companyFilters } = criteria;
    
    return {
      industry: companyFilters?.industries?.join(' OR ') || '',
      technology: companyFilters?.technologies?.join(' OR ') || '',
      location: companyFilters?.locations?.join(' OR ') || '',
      funding: companyFilters?.fundingStage?.join(' OR ') || '',
      keywords: companyFilters?.keywords?.join(' ') || '',
    };
  }

  private parseCompanyDiscoveryResponse(text: string): CompanyDiscoveryResponse {
    // In a real implementation, you'd parse the LLM response more robustly
    // For now, we'll assume the LLM returns properly formatted JSON
    try {
      return JSON.parse(text);
    } catch {
      // Fallback parsing logic
      return {
        companies: [],
        searchSummary: {
          totalFound: 0,
          searchTerms: [],
          sources: [],
          confidence: 0,
        },
        recommendations: ['Failed to parse response - please try again'],
      };
    }
  }

  private parseCompanyProfile(text: string): CompanyProfile {
    try {
      return JSON.parse(text);
    } catch {
      // Fallback parsing logic
      return {
        name: 'Unknown Company',
        description: text.substring(0, 500),
        lastUpdated: new Date(),
        researchNotes: 'Failed to parse structured data',
      };
    }
  }
}

/**
 * Contact Finder Agent
 * Specializes in finding and researching contacts at target companies
 */
export class ContactFinderAgent {
  private agent: Agent;
  private config: AgentConfig;

  constructor(config: Partial<AgentConfig> = {}) {
    this.config = { ...DEFAULT_CONTACT_FINDER_CONFIG, ...config };
    
    const systemPrompt = this.config.customPrompt || `You are a specialized contact finder agent for business development and partnerships.

Your mission:
- Find key contacts at target companies based on search criteria
- Focus on decision-makers, influencers, and relevant professionals
- Extract comprehensive contact information while respecting privacy
- Prioritize publicly available professional information
- Identify the best contacts for business outreach

Research Approach:
- Use professional networks (LinkedIn, company websites)
- Check news articles and press releases for key personnel
- Look for conference speakers, thought leaders, and industry experts
- Find contacts through social media and professional directories
- Cross-reference information for accuracy

Contact Priority:
1. C-level executives and founders
2. VPs and directors in relevant departments
3. Senior managers and team leads
4. Business development and partnership roles
5. Technical decision-makers for tech products

Output Requirements:
- Provide structured contact profiles with all available public information
- Include confidence scores and source citations
- Prioritize contacts by relevance and seniority
- Suggest outreach strategies and connection paths
- Respect privacy and only use publicly available information

Search Strategy:
- Company leadership pages and about sections
- Professional network searches
- News and press release mentions
- Conference and event speaker lists
- Social media professional profiles`;

    this.agent = new Agent({
      name: 'ContactFinderAgent',
      instructions: systemPrompt,
      model: {
        type: 'openai:gpt-4o-mini',
        temperature: this.config.temperature,
        maxTokens: this.config.maxTokens,
      },
      tools: [webSearchTool()],
    });
  }

  /**
   * Find contacts at a specific company
   */
  async findContactsAtCompany(
    company: CompanyProfile,
    searchCriteria?: SearchCriteria,
    options: {
      maxResults?: number;
      prioritizeSenior?: boolean;
      departments?: string[];
    } = {}
  ): Promise<ContactFinderResponse> {
    try {
      const { maxResults = this.config.maxSearchResults, prioritizeSenior = true, departments = [] } = options;

      const prompt = `Find key contacts at ${company.name} ${company.website ? `(${company.website})` : ''}.

Company Information:
${JSON.stringify(company, null, 2)}

Search Requirements:
- Find up to ${maxResults} contacts
- ${prioritizeSenior ? 'Prioritize senior executives and decision-makers' : 'Include all relevant contacts'}
- ${departments.length > 0 ? `Focus on departments: ${departments.join(', ')}` : 'Search across all departments'}
- Use only publicly available information
- Respect privacy and professional boundaries

Target Contact Types:
1. C-level executives (CEO, CTO, CMO, etc.)
2. VPs and Directors
3. Business Development and Partnerships
4. Product and Engineering leaders
5. Sales and Marketing leaders

Search Strategy:
1. Company website leadership/team pages
2. LinkedIn company page and employee search
3. News articles and press releases mentioning executives
4. Conference speaker lists and industry events
5. Professional directory listings

For each contact found, research:
- Professional background and experience
- Current role and responsibilities
- Recent activity and thought leadership
- Contact information (if publicly available)
- Social media presence
- Connection opportunities

Return results in ContactFinderResponse format with confidence scoring.`;

      const response = await run(this.agent, prompt);
      
      const responseText = typeof response === 'string' ? response : response.text || String(response);
      const parsedResponse = this.parseContactFinderResponse(responseText);
      return ContactFinderResponseSchema.parse(parsedResponse);
      
    } catch (error) {
      throw new Error(`Contact search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Research a specific contact in detail
   */
  async researchContact(
    contactName: string,
    companyName?: string,
    linkedinUrl?: string
  ): Promise<Contact> {
    try {
      const prompt = `Research the contact "${contactName}" ${companyName ? `at ${companyName}` : ''} ${linkedinUrl ? `(LinkedIn: ${linkedinUrl})` : ''} in detail.

Provide comprehensive research including:
- Professional background and career history
- Current role and responsibilities
- Education and certifications
- Skills and expertise areas
- Recent professional activity
- Thought leadership and publications
- Social media presence
- Contact information (if publicly available)
- Professional interests and focus areas
- Networking and connection opportunities

Focus on publicly available professional information only.
Return structured data matching the Contact schema.`;

      const response = await run(this.agent, prompt);
      const responseText = typeof response === 'string' ? response : response.text || String(response);
      const parsedContact = this.parseContact(responseText);
      return ContactSchema.parse(parsedContact);
      
    } catch (error) {
      throw new Error(`Contact research failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Find contacts based on search criteria across multiple companies
   */
  async findContactsByRole(
    searchCriteria: SearchCriteria,
    options: {
      maxResults?: number;
      includeStartups?: boolean;
      recentJobChanges?: boolean;
    } = {}
  ): Promise<ContactFinderResponse> {
    try {
      const { maxResults = this.config.maxSearchResults, includeStartups = true, recentJobChanges = false } = options;

      const prompt = `Find contacts matching these criteria across multiple companies:

Search Criteria:
${JSON.stringify(searchCriteria, null, 2)}

Requirements:
- Find up to ${maxResults} contacts
- ${includeStartups ? 'Include startup and scale-up contacts' : 'Focus on established companies'}
- ${recentJobChanges ? 'Prioritize contacts with recent job changes' : 'Include stable contacts'}
- Focus on publicly available professional information
- Provide diverse industry and company representation

Search Strategy:
1. Role-based searches for target job titles
2. Industry-specific professional searches
3. Location-based contact discovery
4. Skill and expertise-based searches
5. Recent news and announcement searches

Return results in ContactFinderResponse format with proper source attribution.`;

      const response = await run(this.agent, prompt);
      
      const responseText = typeof response === 'string' ? response : response.text || String(response);
      const parsedResponse = this.parseContactFinderResponse(responseText);
      return ContactFinderResponseSchema.parse(parsedResponse);
      
    } catch (error) {
      throw new Error(`Contact search by role failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private parseContactFinderResponse(text: string): ContactFinderResponse {
    try {
      return JSON.parse(text);
    } catch {
      return {
        contacts: [],
        searchSummary: {
          totalFound: 0,
          searchTerms: [],
          sources: [],
          confidence: 0,
        },
        recommendations: ['Failed to parse response - please try again'],
      };
    }
  }

  private parseContact(text: string): Contact {
    try {
      return JSON.parse(text);
    } catch {
      return {
        firstName: 'Unknown',
        lastName: 'Contact',
        fullName: 'Unknown Contact',
        lastUpdated: new Date(),
        researchNotes: 'Failed to parse structured data',
      };
    }
  }
}

/**
 * Factory function to create configured agents
 */
export function createZebraHuntingAgents(config: {
  companyDiscoveryConfig?: Partial<AgentConfig>;
  contactFinderConfig?: Partial<AgentConfig>;
}) {
  const companyAgent = new CompanyDiscoveryAgent(config.companyDiscoveryConfig);
  const contactAgent = new ContactFinderAgent(config.contactFinderConfig);

  return {
    companyAgent,
    contactAgent,
    
    // Convenience methods
    async huntZebras(searchCriteria: SearchCriteria) {
      // First find companies
      const companyResults = await companyAgent.discoverCompanies(searchCriteria);
      
      // Then find contacts at those companies
      const contactPromises = companyResults.companies.map(company => 
        contactAgent.findContactsAtCompany(company, searchCriteria, { maxResults: 5 })
      );
      
      const contactResults = await Promise.allSettled(contactPromises);
      
      const allContacts: Contact[] = [];
      contactResults.forEach(result => {
        if (result.status === 'fulfilled') {
          allContacts.push(...result.value.contacts);
        }
      });
      
      return {
        companies: companyResults.companies,
        contacts: allContacts,
        searchSummary: {
          companiesFound: companyResults.companies.length,
          contactsFound: allContacts.length,
          totalSearches: 1 + contactResults.length,
        }
      };
    }
  };
}

// Export factory function as default
export default createZebraHuntingAgents;