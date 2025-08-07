import { NextRequest, NextResponse } from 'next/server';
import { discoverCompanies } from '@/lib/agents-simple';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { criteria, customPrompt } = body;
    
    const result = await discoverCompanies(criteria, customPrompt);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Discovery error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Discovery failed' },
      { status: 500 }
    );
  }
}