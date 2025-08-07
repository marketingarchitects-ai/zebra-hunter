import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { CompanyDiscoveryAgent } from '@/lib/agents';
import { storage } from '@/lib/storage';
import { SearchCriteriaSchema, type SearchCriteria, type CompanyProfile } from '@/lib/types';

// Request validation schema
const DiscoverRequestSchema = z.object({
  searchCriteria: SearchCriteriaSchema,
  sessionId: z.string().uuid().optional(),
  agentConfig: z.object({
    companyDiscoveryPrompt: z.string().optional(),
    maxResults: z.number().min(1).max(50).optional(),
    includeCompetitors: z.boolean().optional(),
    focusOnRecent: z.boolean().optional(),
  }).optional(),
});

type DiscoverRequest = z.infer<typeof DiscoverRequestSchema>;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request
    const validatedRequest: DiscoverRequest = DiscoverRequestSchema.parse(body);
    const { searchCriteria, sessionId, agentConfig = {} } = validatedRequest;

    // Initialize storage
    await storage.initialize();

    // Create or load session
    let currentSessionId = sessionId;
    if (!currentSessionId) {
      currentSessionId = uuidv4();
      await storage.saveSession({
        id: currentSessionId,
        name: searchCriteria.name || `Discovery Session - ${new Date().toLocaleDateString()}`,
        description: searchCriteria.description || 'Company discovery session',
        searchCriteria,
        companies: [],
        contacts: [],
        status: 'active',
        progress: {
          companiesFound: 0,
          contactsFound: 0,
          totalSearches: 0,
        },
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    // Save search criteria
    await storage.saveCriteria(searchCriteria);

    // Create company discovery agent with custom config
    const agent = new CompanyDiscoveryAgent({
      customPrompt: agentConfig.companyDiscoveryPrompt,
      maxSearchResults: agentConfig.maxResults || 10,
    });

    // Discover companies
    const discoveryResponse = await agent.discoverCompanies(searchCriteria, {
      maxResults: agentConfig.maxResults || 10,
      includeCompetitors: agentConfig.includeCompetitors ?? true,
      focusOnRecent: agentConfig.focusOnRecent ?? true,
    });

    // Save discovered companies to storage
    const savedCompanyIds: string[] = [];
    for (const company of discoveryResponse.companies) {
      const companyId = await storage.saveCompany(company);
      savedCompanyIds.push(companyId);
    }

    // Update session with discovered companies
    const session = await storage.loadSession(currentSessionId);
    if (session) {
      const updatedSession = {
        ...session,
        companies: discoveryResponse.companies,
        progress: {
          ...session.progress,
          companiesFound: discoveryResponse.companies.length,
          lastSearchDate: new Date(),
          totalSearches: session.progress.totalSearches + 1,
        },
        updatedAt: new Date(),
      };
      await storage.saveSession(updatedSession);
    }

    // Return response
    return NextResponse.json({
      success: true,
      sessionId: currentSessionId,
      companies: discoveryResponse.companies,
      searchSummary: discoveryResponse.searchSummary,
      recommendations: discoveryResponse.recommendations,
      savedCompanyIds,
      message: `Found ${discoveryResponse.companies.length} companies matching your criteria`,
    });

  } catch (error) {
    console.error('Company discovery error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request data',
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to discover companies',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve discovery status or previous results
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required' },
        { status: 400 }
      );
    }

    await storage.initialize();
    const session = await storage.loadSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      session,
      companies: session.companies,
      progress: session.progress,
    });

  } catch (error) {
    console.error('Get discovery status error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to retrieve discovery status',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}