import { NextRequest, NextResponse } from 'next/server';
import { findContacts } from '@/lib/agents-simple';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { companyNames, customPrompt } = body;
    
    const result = await findContacts(companyNames, customPrompt);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Contact discovery error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Contact discovery failed' },
      { status: 500 }
    );
  }
}