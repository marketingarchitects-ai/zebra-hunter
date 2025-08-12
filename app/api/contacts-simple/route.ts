import { NextRequest, NextResponse } from 'next/server';
import { findContacts } from '@/lib/agents-simple';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { companyNames, prompt } = body;
    
    // Validate input
    if (!Array.isArray(companyNames)) {
      return NextResponse.json(
        { error: 'companyNames must be an array' },
        { status: 400 }
      );
    }

    if (companyNames.length === 0) {
      return NextResponse.json(
        { error: 'At least one company name is required' },
        { status: 400 }
      );
    }

    if (companyNames.length > 50) {
      return NextResponse.json(
        { error: 'Maximum 50 companies allowed per request' },
        { status: 400 }
      );
    }

    // Validate all company names are non-empty strings
    for (let i = 0; i < companyNames.length; i++) {
      const name = companyNames[i];
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json(
          { error: `Company name at index ${i} is invalid. Must be a non-empty string.` },
          { status: 400 }
        );
      }
    }

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: 'Prompt is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    // Validate prompt length (reasonable limit)
    if (prompt.length > 10000) {
      return NextResponse.json(
        { error: 'Prompt is too long. Maximum 10,000 characters allowed.' },
        { status: 400 }
      );
    }
    
    // Fallback: if no API key, return sample contacts so the UI still works
    if (!process.env.OPENAI_API_KEY) {
      const contacts = companyNames.flatMap((name: string) => [
        {
          name: 'Alex Johnson',
          title: 'VP Marketing',
          company: name,
          linkedin: 'https://www.linkedin.com/in/example',
          email: 'alex.johnson@example.com',
        },
        {
          name: 'Taylor Smith',
          title: 'Director of Growth',
          company: name,
          linkedin: 'https://www.linkedin.com/in/example2',
          email: 'taylor.smith@example.com',
        },
      ]);
      return NextResponse.json({ contacts });
    }

    const result = await findContacts(companyNames, prompt);
    return NextResponse.json(result);
    
  } catch (error) {
    console.error('Contact discovery error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Contact discovery failed' },
      { status: 500 }
    );
  }
}