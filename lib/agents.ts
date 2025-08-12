import { Agent, webSearchTool, run } from '@openai/agents';
import {
  CompanyProfileSchema,
  ContactSchema,
  CompanyDiscoveryResponseSchema,
  ContactFinderResponseSchema,
  type SearchCriteria,
  type CompanyProfile,
  type Contact,
  type CompanyDiscoveryResponse,
  type ContactFinderResponse,
  type AgentConfig,
} from './types';

// Type guard to safely extract agent results
type AgentResult = {
  finalOutput?: unknown;
};

function extractAgentResult<T>(result: unknown): T {
  if (typeof result === 'object' && result !== null && 'finalOutput' in result) {
    const agentResult = result as AgentResult;
    if (agentResult.finalOutput !== undefined) {
      return agentResult.finalOutput as T;
    }
  }
  return result as T;
}

const DEFAULT_COMPANY_DISCOVERY_CONFIG: AgentConfig = {
  model: 'gpt-4o',
  temperature: 0.3,
  maxTokens: 3000,
  searchDepth: 'medium',
  maxSearchResults: 10,
};

const DEFAULT_CONTACT_FINDER_CONFIG: AgentConfig = {
  model: 'gpt-4o',
  temperature: 0.2,
  maxTokens: 2000,
  searchDepth: 'medium',
  maxSearchResults: 8,
};

export class CompanyDiscoveryAgent {
  private agent: any;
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
      model: this.config.model,
      tools: [webSearchTool({ searchContextSize: 'low' })],
      outputType: CompanyDiscoveryResponseSchema,
    });
  }

  async discoverCompanies(
    searchCriteria: SearchCriteria,
    options: {
      maxResults?: number;
      includeCompetitors?: boolean;
      focusOnRecent?: boolean;
    } = {}
  ): Promise<CompanyDiscoveryResponse> {
    const { maxResults = this.config.maxSearchResults, includeCompetitors = true, focusOnRecent = true } = options;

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

    const result = await run(this.agent, prompt, { maxTurns: 6 });
    return extractAgentResult<CompanyDiscoveryResponse>(result);
  }

  async researchCompany(companyName: string, website?: string): Promise<CompanyProfile> {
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

    const researchAgent = new Agent({
      name: 'CompanyResearchAgent',
      instructions: 'Research a single company and return a structured CompanyProfile.',
      model: this.config.model,
      tools: [webSearchTool({ searchContextSize: 'low' })],
      outputType: CompanyProfileSchema,
    });

    const result = await run(researchAgent, prompt, { maxTurns: 6 });
    return extractAgentResult<CompanyProfile>(result);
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
}

export class ContactFinderAgent {
  private agent: any;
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
      model: this.config.model,
      tools: [webSearchTool({ searchContextSize: 'low' })],
      outputType: ContactFinderResponseSchema,
    });
  }

  async findContactsAtCompany(
    company: CompanyProfile,
    _searchCriteria?: SearchCriteria,
    options: { maxResults?: number; prioritizeSenior?: boolean; departments?: string[] } = {}
  ): Promise<ContactFinderResponse> {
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

For each contact found, research:
- Professional background and experience
- Current role and responsibilities
- Recent activity and thought leadership
- Contact information (if publicly available)
- Social media presence
- Connection opportunities

Return results in ContactFinderResponse format with confidence scoring.`;

    const result = await run(this.agent, prompt, { maxTurns: 6 });
    return extractAgentResult<ContactFinderResponse>(result);
  }

  async researchContact(contactName: string, companyName?: string, linkedinUrl?: string): Promise<Contact> {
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

    const researchAgent = new Agent({
      name: 'ContactResearchAgent',
      instructions: 'Research a single contact and return a structured Contact.',
      model: this.config.model,
      tools: [webSearchTool({ searchContextSize: 'low' })],
      outputType: ContactSchema,
    });

    const result = await run(researchAgent, prompt, { maxTurns: 6 });
    return extractAgentResult<Contact>(result);
  }

  async findContactsByRole(
    searchCriteria: SearchCriteria,
    options: { maxResults?: number; includeStartups?: boolean; recentJobChanges?: boolean } = {}
  ): Promise<ContactFinderResponse> {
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

Return results in ContactFinderResponse format with proper source attribution.`;

    const result = await run(this.agent, prompt, { maxTurns: 6 });
    return extractAgentResult<ContactFinderResponse>(result);
  }
}

export function createZebraHuntingAgents(config: {
  companyDiscoveryConfig?: Partial<AgentConfig>;
  contactFinderConfig?: Partial<AgentConfig>;
}) {
  const companyAgent = new CompanyDiscoveryAgent(config.companyDiscoveryConfig);
  const contactAgent = new ContactFinderAgent(config.contactFinderConfig);

  return {
    companyAgent,
    contactAgent,
    async huntZebras(searchCriteria: SearchCriteria) {
      const companyResults = await companyAgent.discoverCompanies(searchCriteria);
      const contactPromises = companyResults.companies.map((company) =>
        contactAgent.findContactsAtCompany(company, searchCriteria, { maxResults: 5 })
      );
      const contactResults = await Promise.allSettled(contactPromises);
      const allContacts: Contact[] = [];
      contactResults.forEach((res) => {
        if (res.status === 'fulfilled') {
          allContacts.push(...res.value.contacts);
        }
      });
      return {
        companies: companyResults.companies,
        contacts: allContacts,
        searchSummary: {
          companiesFound: companyResults.companies.length,
          contactsFound: allContacts.length,
          totalSearches: 1 + contactResults.length,
        },
      };
    },
  };
}

export default createZebraHuntingAgents;
