import { NextRequest, NextResponse } from 'next/server';
import { discoverCompanies } from '@/lib/agents-simple';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt } = body;
    
    // Validate input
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
    
    // Fallback: if no API key, return sample data so the UI still works
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        companies: [
          {
            name: 'Acme AI',
            website: 'https://acme.ai',
            industry: 'B2B SaaS',
            employeeCount: '120',
            location: 'San Francisco, CA',
            description: 'AI-powered workflow automation for enterprise operations.'
          },
          {
            name: 'HealthFlow',
            website: 'https://healthflow.com',
            industry: 'Healthcare IT',
            employeeCount: '220',
            location: 'Boston, MA',
            description: 'Clinical data platform improving patient outcomes with ML.'
          },
          {
            name: 'FinSight',
            website: 'https://finsight.io',
            industry: 'FinTech',
            employeeCount: '85',
            location: 'New York, NY',
            description: 'Real-time fraud detection and risk scoring for payments.'
          }
        ]
      });
    }

    const result = await discoverCompanies(prompt);
    return NextResponse.json(result);
    
  } catch (error) {
    console.error('Discovery error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Discovery failed' },
      { status: 500 }
    );
  }
}