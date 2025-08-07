import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '@/lib/storage';
import { SearchCriteriaSchema, type ResearchSession } from '@/lib/types';

// Request validation schema for creating sessions
const CreateSessionRequestSchema = z.object({
  name: z.string().min(1, 'Session name is required'),
  description: z.string().optional(),
  searchCriteria: SearchCriteriaSchema.optional(),
  tags: z.array(z.string()).optional(),
});

type CreateSessionRequest = z.infer<typeof CreateSessionRequestSchema>;

// GET endpoint to list all sessions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as 'active' | 'paused' | 'completed' | 'archived' | null;
    const limit = searchParams.get('limit');
    const tag = searchParams.get('tag');

    await storage.initialize();

    // Get all sessions
    let sessions = await storage.listSessions();

    // Filter by status if provided
    if (status) {
      sessions = sessions.filter(session => session.status === status);
    }

    // Filter by tag if provided
    if (tag) {
      sessions = sessions.filter(session => 
        session.tags.some(sessionTag => 
          sessionTag.toLowerCase().includes(tag.toLowerCase())
        )
      );
    }

    // Limit results if provided
    if (limit) {
      const limitNum = parseInt(limit, 10);
      if (!isNaN(limitNum) && limitNum > 0) {
        sessions = sessions.slice(0, limitNum);
      }
    }

    // Calculate summary statistics
    const summary = {
      total: sessions.length,
      active: sessions.filter(s => s.status === 'active').length,
      completed: sessions.filter(s => s.status === 'completed').length,
      paused: sessions.filter(s => s.status === 'paused').length,
      archived: sessions.filter(s => s.status === 'archived').length,
      totalCompanies: sessions.reduce((sum, s) => sum + s.progress.companiesFound, 0),
      totalContacts: sessions.reduce((sum, s) => sum + s.progress.contactsFound, 0),
    };

    return NextResponse.json({
      success: true,
      sessions,
      summary,
      message: `Retrieved ${sessions.length} sessions`,
    });

  } catch (error) {
    console.error('Get sessions error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to retrieve sessions',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// POST endpoint to create a new session
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request
    const validatedRequest: CreateSessionRequest = CreateSessionRequestSchema.parse(body);
    const { name, description, searchCriteria, tags = [] } = validatedRequest;

    await storage.initialize();

    // Create new session
    const sessionId = uuidv4();
    const newSession: ResearchSession = {
      id: sessionId,
      name,
      description,
      searchCriteria,
      companies: [],
      contacts: [],
      status: 'active',
      progress: {
        companiesFound: 0,
        contactsFound: 0,
        totalSearches: 0,
      },
      tags,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Save the session
    await storage.saveSession(newSession);

    return NextResponse.json({
      success: true,
      sessionId,
      session: newSession,
      message: `Session "${name}" created successfully`,
    });

  } catch (error) {
    console.error('Create session error:', error);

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
        error: 'Failed to create session',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// PUT endpoint to update session status or metadata
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    const updateSchema = z.object({
      sessionId: z.string().uuid(),
      updates: z.object({
        name: z.string().optional(),
        description: z.string().optional(),
        status: z.enum(['active', 'paused', 'completed', 'archived']).optional(),
        tags: z.array(z.string()).optional(),
        notes: z.string().optional(),
      }),
    });

    const { sessionId, updates } = updateSchema.parse(body);

    await storage.initialize();

    // Load existing session
    const existingSession = await storage.loadSession(sessionId);
    if (!existingSession) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // Update session
    const updatedSession = {
      ...existingSession,
      ...updates,
      updatedAt: new Date(),
    };

    await storage.saveSession(updatedSession);

    return NextResponse.json({
      success: true,
      sessionId,
      session: updatedSession,
      message: 'Session updated successfully',
    });

  } catch (error) {
    console.error('Update session error:', error);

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
        error: 'Failed to update session',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// DELETE endpoint to delete a session
export async function DELETE(request: NextRequest) {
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

    // Check if session exists
    const session = await storage.loadSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // Delete the session
    const deleted = await storage.deleteSession(sessionId);
    
    if (deleted) {
      return NextResponse.json({
        success: true,
        sessionId,
        message: `Session "${session.name}" deleted successfully`,
      });
    } else {
      return NextResponse.json(
        { success: false, error: 'Failed to delete session' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Delete session error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete session',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}