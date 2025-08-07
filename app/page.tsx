'use client';

import { useState, useEffect } from 'react';
import { type CompanyProfile, type Contact, type SearchCriteria } from '@/lib/types';
import CompanyList from '@/app/components/CompanyList';
import ContactList from '@/app/components/ContactList';

interface DiscoveryResponse {
  success: boolean;
  sessionId: string;
  companies: CompanyProfile[];
  searchSummary: {
    totalFound: number;
    searchTerms: string[];
    sources: string[];
    confidence: number;
  };
  recommendations?: string[];
  message: string;
}

interface ContactResponse {
  success: boolean;
  sessionId: string;
  contactResults: {
    company: CompanyProfile;
    contacts: Contact[];
    error?: string;
  }[];
  summary: {
    companiesSearched: number;
    successfulSearches: number;
    totalContactsFound: number;
    contactsPerCompany: number;
  };
  message: string;
}

interface FormData {
  // Search Criteria
  searchName: string;
  description: string;
  
  // Company Filters
  industries: string;
  companySize: string[];
  fundingStage: string[];
  locations: string;
  technologies: string;
  keywords: string;
  excludeKeywords: string;
  maxResults: number;
  
  // Agent Configuration
  companyDiscoveryPrompt: string;
  contactFinderPrompt: string;
  
  // Contact Criteria
  jobTitles: string;
  departments: string;
  seniority: string[];
  maxContactsPerCompany: number;
}

export default function ZebraHunter() {
  // State management
  const [currentStep, setCurrentStep] = useState<'setup' | 'companies' | 'contacts'>('setup');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Data state
  const [companies, setCompanies] = useState<CompanyProfile[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<CompanyProfile[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  
  // Form state
  const [formData, setFormData] = useState<FormData>({
    searchName: '',
    description: '',
    industries: '',
    companySize: [],
    fundingStage: [],
    locations: '',
    technologies: '',
    keywords: '',
    excludeKeywords: '',
    maxResults: 10,
    companyDiscoveryPrompt: `You are a specialized company discovery agent for "zebra hunting" - finding high-potential companies.

Focus on innovative, fast-growing companies that match the search criteria.
Look for companies with recent funding, product launches, or significant news.
Prioritize technology companies, startups, and scale-ups.
Provide comprehensive company profiles with all available information.`,
    contactFinderPrompt: `You are a specialized contact finder agent for business development.

Find key contacts at target companies - focus on decision-makers and influencers.
Prioritize C-level executives, VPs, directors, and senior managers.
Look for business development, partnerships, and technical decision-maker roles.
Use only publicly available professional information.`,
    jobTitles: '',
    departments: '',
    seniority: [],
    maxContactsPerCompany: 5,
  });

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleArrayFieldChange = (field: keyof FormData, value: string) => {
    const arrayValue = value.split(',').map(item => item.trim()).filter(Boolean);
    updateFormData(field, arrayValue);
  };

  const buildSearchCriteria = (): SearchCriteria => {
    return {
      name: formData.searchName,
      description: formData.description,
      companyFilters: {
        industries: formData.industries ? formData.industries.split(',').map(i => i.trim()).filter(Boolean) : [],
        companySize: formData.companySize.length > 0 ? formData.companySize as any[] : undefined,
        fundingStage: formData.fundingStage.length > 0 ? formData.fundingStage as any[] : undefined,
        locations: formData.locations ? formData.locations.split(',').map(l => l.trim()).filter(Boolean) : [],
        technologies: formData.technologies ? formData.technologies.split(',').map(t => t.trim()).filter(Boolean) : [],
        keywords: formData.keywords ? formData.keywords.split(',').map(k => k.trim()).filter(Boolean) : [],
        excludeKeywords: formData.excludeKeywords ? formData.excludeKeywords.split(',').map(k => k.trim()).filter(Boolean) : [],
      },
      contactFilters: {
        jobTitles: formData.jobTitles ? formData.jobTitles.split(',').map(j => j.trim()).filter(Boolean) : [],
        departments: formData.departments ? formData.departments.split(',').map(d => d.trim()).filter(Boolean) : [],
        seniority: formData.seniority.length > 0 ? formData.seniority as any[] : undefined,
      },
      maxResults: formData.maxResults,
      prioritizeRecent: true,
      includeStartups: true,
      createdAt: new Date(),
    };
  };

  const handleDiscoverCompanies = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const searchCriteria = buildSearchCriteria();
      
      const response = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchCriteria,
          sessionId,
          agentConfig: {
            companyDiscoveryPrompt: formData.companyDiscoveryPrompt,
            maxResults: formData.maxResults,
            includeCompetitors: true,
            focusOnRecent: true,
          },
        }),
      });

      const data: DiscoveryResponse = await response.json();
      
      if (data.success) {
        setSessionId(data.sessionId);
        setCompanies(data.companies);
        setCurrentStep('companies');
      } else {
        throw new Error(data.message || 'Failed to discover companies');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to discover companies');
    } finally {
      setLoading(false);
    }
  };

  const handleFindContacts = async () => {
    if (selectedCompanies.length === 0) {
      setError('Please select at least one company to find contacts for.');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companies: selectedCompanies,
          sessionId,
          agentConfig: {
            contactFinderPrompt: formData.contactFinderPrompt,
            maxResults: formData.maxContactsPerCompany,
            prioritizeSenior: true,
            departments: formData.departments ? formData.departments.split(',').map(d => d.trim()) : [],
          },
          contactCriteria: {
            jobTitles: formData.jobTitles ? formData.jobTitles.split(',').map(j => j.trim()) : [],
            departments: formData.departments ? formData.departments.split(',').map(d => d.trim()) : [],
            seniority: formData.seniority,
          },
        }),
      });

      const data: ContactResponse = await response.json();
      
      if (data.success) {
        const allContacts = data.contactResults.flatMap(result => result.contacts);
        setContacts(allContacts);
        setCurrentStep('contacts');
      } else {
        throw new Error(data.message || 'Failed to find contacts');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to find contacts');
    } finally {
      setLoading(false);
    }
  };

  const resetToSetup = () => {
    setCurrentStep('setup');
    setCompanies([]);
    setSelectedCompanies([]);
    setContacts([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Zebra Hunter</h1>
          <p className="text-gray-600">Discover high-potential companies and their key contacts</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <nav aria-label="Progress">
            <ol className="flex items-center justify-center space-x-4">
              {[
                { id: 'setup', name: 'Setup Search', status: currentStep === 'setup' ? 'current' : (currentStep === 'companies' || currentStep === 'contacts') ? 'complete' : 'upcoming' },
                { id: 'companies', name: 'Select Companies', status: currentStep === 'companies' ? 'current' : currentStep === 'contacts' ? 'complete' : 'upcoming' },
                { id: 'contacts', name: 'View Contacts', status: currentStep === 'contacts' ? 'current' : 'upcoming' },
              ].map((step) => (
                <li key={step.id} className="flex items-center">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                    step.status === 'complete' 
                      ? 'bg-blue-600 border-blue-600 text-white' 
                      : step.status === 'current' 
                        ? 'border-blue-600 text-blue-600' 
                        : 'border-gray-300 text-gray-300'
                  }`}>
                    {step.status === 'complete' ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <span className="text-sm font-medium">{step.id === 'setup' ? '1' : step.id === 'companies' ? '2' : '3'}</span>
                    )}
                  </div>
                  <span className={`ml-2 text-sm font-medium ${
                    step.status === 'current' ? 'text-blue-600' : step.status === 'complete' ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.name}
                  </span>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{error}</p>
                </div>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setError(null)}
                  className="text-red-400 hover:text-red-600"
                >
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step Content */}
        {currentStep === 'setup' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Configure Your Search</h2>
            
            <div className="space-y-6">
              {/* Search Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Search Name *
                  </label>
                  <input
                    type="text"
                    value={formData.searchName}
                    onChange={(e) => updateFormData('searchName', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g., AI Startups Q4 2024"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Results
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={formData.maxResults}
                    onChange={(e) => updateFormData('maxResults', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => updateFormData('description', e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Describe your search criteria and goals..."
                />
              </div>

              {/* Company Filters */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Company Filters</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Industries
                    </label>
                    <input
                      type="text"
                      value={formData.industries}
                      onChange={(e) => updateFormData('industries', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="AI, SaaS, FinTech"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Locations
                    </label>
                    <input
                      type="text"
                      value={formData.locations}
                      onChange={(e) => updateFormData('locations', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="San Francisco, New York, Austin"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Technologies
                    </label>
                    <input
                      type="text"
                      value={formData.technologies}
                      onChange={(e) => updateFormData('technologies', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="React, Python, AWS"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Keywords
                    </label>
                    <input
                      type="text"
                      value={formData.keywords}
                      onChange={(e) => updateFormData('keywords', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="machine learning, automation"
                    />
                  </div>
                </div>
                
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Company Size
                    </label>
                    <select
                      multiple
                      value={formData.companySize}
                      onChange={(e) => updateFormData('companySize', Array.from(e.target.selectedOptions, option => option.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      size={3}
                    >
                      <option value="startup">Startup</option>
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Funding Stage
                    </label>
                    <select
                      multiple
                      value={formData.fundingStage}
                      onChange={(e) => updateFormData('fundingStage', Array.from(e.target.selectedOptions, option => option.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      size={3}
                    >
                      <option value="pre-seed">Pre-Seed</option>
                      <option value="seed">Seed</option>
                      <option value="series-a">Series A</option>
                      <option value="series-b">Series B</option>
                      <option value="series-c">Series C</option>
                      <option value="ipo">IPO</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Agent Prompts */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Agent Configuration</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Company Discovery Prompt
                    </label>
                    <textarea
                      value={formData.companyDiscoveryPrompt}
                      onChange={(e) => updateFormData('companyDiscoveryPrompt', e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="Customize how the AI discovers companies..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Finder Prompt
                    </label>
                    <textarea
                      value={formData.contactFinderPrompt}
                      onChange={(e) => updateFormData('contactFinderPrompt', e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="Customize how the AI finds contacts..."
                    />
                  </div>
                </div>
              </div>

              {/* Contact Criteria */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Contact Criteria</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Job Titles
                    </label>
                    <input
                      type="text"
                      value={formData.jobTitles}
                      onChange={(e) => updateFormData('jobTitles', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="CEO, CTO, VP Engineering"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Departments
                    </label>
                    <input
                      type="text"
                      value={formData.departments}
                      onChange={(e) => updateFormData('departments', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="Engineering, Business Development"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Seniority Level
                    </label>
                    <select
                      multiple
                      value={formData.seniority}
                      onChange={(e) => updateFormData('seniority', Array.from(e.target.selectedOptions, option => option.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                      size={3}
                    >
                      <option value="c-level">C-Level</option>
                      <option value="founder">Founder</option>
                      <option value="vp">VP</option>
                      <option value="svp">SVP</option>
                      <option value="director">Director</option>
                      <option value="senior">Senior</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Contacts Per Company
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={formData.maxContactsPerCompany}
                      onChange={(e) => updateFormData('maxContactsPerCompany', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  onClick={handleDiscoverCompanies}
                  disabled={loading || !formData.searchName}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Discovering Companies...' : 'Discover Companies'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Companies Step */}
        {currentStep === 'companies' && (
          <div className="space-y-6">
            <CompanyList
              companies={companies}
              loading={loading}
              error={error || undefined}
              onSelectionChange={setSelectedCompanies}
              selectedCompanies={selectedCompanies}
              showSelection={true}
            />
            
            {companies.length > 0 && (
              <div className="flex justify-between">
                <button
                  onClick={resetToSetup}
                  className="bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Back to Setup
                </button>
                <button
                  onClick={handleFindContacts}
                  disabled={loading || selectedCompanies.length === 0}
                  className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Finding Contacts...' : `Find Contacts (${selectedCompanies.length} companies)`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Contacts Step */}
        {currentStep === 'contacts' && (
          <div className="space-y-6">
            <ContactList
              contacts={contacts}
              loading={loading}
              error={error || undefined}
              groupByCompany={true}
            />
            
            {contacts.length > 0 && (
              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentStep('companies')}
                  className="bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Back to Companies
                </button>
                <button
                  onClick={resetToSetup}
                  className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  New Search
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
