import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ContactFinderAgent } from '@/lib/agents';
import { storage } from '@/lib/storage';
import { CompanyProfileSchema, type CompanyProfile, type Contact } from '@/lib/types';

// Request validation schema
const ContactsRequestSchema = z.object({
  companies: z.array(CompanyProfileSchema).min(1, 'At least one company is required'),
  sessionId: z.string().uuid(),
  agentConfig: z.object({
    contactFinderPrompt: z.string().optional(),
    maxResults: z.number().min(1).max(20).optional(),
    prioritizeSenior: z.boolean().optional(),
    departments: z.array(z.string()).optional(),
  }).optional(),
  contactCriteria: z.object({
    jobTitles: z.array(z.string()).optional(),
    departments: z.array(z.string()).optional(),
    seniority: z.array(z.enum(['entry', 'mid', 'senior', 'director', 'vp', 'svp', 'c-level', 'founder'])).optional(),
  }).optional(),
});

type ContactsRequest = z.infer<typeof ContactsRequestSchema>;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request
    const validatedRequest: ContactsRequest = ContactsRequestSchema.parse(body);
    const { companies, sessionId, agentConfig = {}, contactCriteria = {} } = validatedRequest;

    // Initialize storage
    await storage.initialize();

    // Load session
    const session = await storage.loadSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // Create contact finder agent with custom config
    const agent = new ContactFinderAgent({
      customPrompt: agentConfig.contactFinderPrompt,
      maxSearchResults: agentConfig.maxResults || 5,
    });

    // Find contacts for each company
    const contactResults: { 
      company: CompanyProfile; 
      contacts: Contact[]; 
      error?: string;
    }[] = [];
    
    const allContacts: Contact[] = [];
    const savedContactIds: string[] = [];

    for (const company of companies) {
      try {
        const contactResponse = await agent.findContactsAtCompany(
          company,
          session.searchCriteria,
          {
            maxResults: agentConfig.maxResults || 5,
            prioritizeSenior: agentConfig.prioritizeSenior ?? true,
            departments: agentConfig.departments || contactCriteria.departments || [],
          }
        );

        // Filter contacts based on criteria if provided
        let filteredContacts = contactResponse.contacts;
        
        if (contactCriteria.jobTitles && contactCriteria.jobTitles.length > 0) {
          filteredContacts = filteredContacts.filter(contact => 
            contact.jobTitle && 
            contactCriteria.jobTitles!.some(title => 
              contact.jobTitle!.toLowerCase().includes(title.toLowerCase())
            )
          );
        }

        if (contactCriteria.seniority && contactCriteria.seniority.length > 0) {
          filteredContacts = filteredContacts.filter(contact => 
            contact.seniority && contact.seniority !== 'unknown' && contactCriteria.seniority!.includes(contact.seniority as any)
          );
        }

        // Save contacts to storage
        for (const contact of filteredContacts) {
          // Associate contact with company
          const contactWithCompany = {
            ...contact,
            companyId: company.id,
            companyName: company.name,
          };
          
          const contactId = await storage.saveContact(contactWithCompany);
          savedContactIds.push(contactId);
          allContacts.push(contactWithCompany);
        }

        contactResults.push({
          company,
          contacts: filteredContacts,
        });

      } catch (error) {
        console.error(`Error finding contacts for ${company.name}:`, error);
        contactResults.push({
          company,
          contacts: [],
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Update session with contacts
    const updatedSession = {
      ...session,
      contacts: [...session.contacts, ...allContacts],
      progress: {
        ...session.progress,
        contactsFound: session.progress.contactsFound + allContacts.length,
        lastSearchDate: new Date(),
        totalSearches: session.progress.totalSearches + companies.length,
      },
      updatedAt: new Date(),
    };
    await storage.saveSession(updatedSession);

    // Generate summary
    const successfulSearches = contactResults.filter(result => !result.error).length;
    const totalContactsFound = allContacts.length;

    return NextResponse.json({
      success: true,
      sessionId,
      contactResults,
      summary: {
        companiesSearched: companies.length,
        successfulSearches,
        totalContactsFound,
        contactsPerCompany: Math.round(totalContactsFound / Math.max(successfulSearches, 1)),
      },
      savedContactIds,
      message: `Found ${totalContactsFound} contacts across ${successfulSearches} companies`,
    });

  } catch (error) {
    console.error('Contact finding error:', error);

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
        error: 'Failed to find contacts',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve contacts for a session or company
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const companyId = searchParams.get('companyId');

    await storage.initialize();

    if (sessionId) {
      // Get all contacts for a session
      const session = await storage.loadSession(sessionId);
      if (!session) {
        return NextResponse.json(
          { success: false, error: 'Session not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        sessionId,
        contacts: session.contacts,
        progress: session.progress,
      });

    } else if (companyId) {
      // Get contacts for a specific company
      const contacts = await storage.searchContacts({ companyId });
      return NextResponse.json({
        success: true,
        companyId,
        contacts,
      });

    } else {
      return NextResponse.json(
        { success: false, error: 'Either sessionId or companyId is required' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Get contacts error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to retrieve contacts',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}