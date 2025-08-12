'use client';

import { useState } from 'react';
import { type Company, type Contact } from '@/lib/agents-simple';
import ErrorDisplay from '../components/ErrorDisplay';
import SimpleCompanyList from '../components/SimpleCompanyList';
import SimpleContactList from '../components/SimpleContactList';

export default function SimpleZebraHunter() {
  const [step, setStep] = useState<'setup' | 'companies' | 'contacts'>('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  // Form data
  const [discoveryPrompt, setDiscoveryPrompt] = useState(`You are a company discovery specialist with access to web search.

Find 25 high-growth B2B SaaS companies that:
- Are in industries like FinTech, Healthcare IT, or Marketing Tech
- Use AI, Machine Learning, or Cloud technologies  
- Have 50-500 employees
- Recently raised funding or launched new products

Use multiple searches with different keywords to find all 25 companies.
Return structured data with: name, website, industry, employeeCount, location, description`);
  
  const [contactPrompt, setContactPrompt] = useState(`You are a contact discovery specialist with access to web search.

Find 2-4 key decision makers (Marketing Directors, VPs, CMOs, Growth Leaders).
Return structured data with: name, title, company, linkedin, email`);
  
  // Results
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<Set<string>>(new Set());
  const [contacts, setContacts] = useState<Contact[]>([]);

  const handleDiscovery = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/discover-simple', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: discoveryPrompt,
        }),
      });
      
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to discover companies');
      
      setCompanies(result.companies || []);
      setStep('companies');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to discover companies');
    } finally {
      setLoading(false);
    }
  };

  const handleContactDiscovery = async () => {
    setLoading(true);
    setError('');
    
    try {
      const selectedNames = companies
        .filter(c => selectedCompanies.has(c.name))
        .map(c => c.name);
      
      const response = await fetch('/api/contacts-simple', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyNames: selectedNames,
          prompt: contactPrompt,
        }),
      });
      
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to find contacts');
      
      setContacts(result.contacts || []);
      setStep('contacts');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to find contacts');
    } finally {
      setLoading(false);
    }
  };

  const toggleCompany = (name: string) => {
    const newSelected = new Set(selectedCompanies);
    if (newSelected.has(name)) {
      newSelected.delete(name);
    } else {
      newSelected.add(name);
    }
    setSelectedCompanies(newSelected);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-6xl mx-auto p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">🦓 Zebra Hunter</h1>
          <p className="text-gray-600">AI-powered B2B company and contact discovery</p>
        </div>
        
        {error && <ErrorDisplay error={error} onDismiss={() => setError('')} />}

        {step === 'setup' && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">Step 1: Configure Agent Instructions</h2>
              <p className="text-gray-600 text-sm mt-1">Direct control over the AI agents - edit the prompts below</p>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  🎯 Company Discovery Agent Instructions
                </label>
                <p className="text-xs text-gray-500 mb-2">This is the exact prompt sent to the agent. Edit it to control the agent's behavior.</p>
                <textarea
                  value={discoveryPrompt}
                  onChange={(e) => setDiscoveryPrompt(e.target.value)}
                  className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none font-mono text-sm"
                  rows={10}
                  placeholder="Enter the full agent instructions..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  🔍 Contact Discovery Agent Instructions
                </label>
                <p className="text-xs text-gray-500 mb-2">This prompt is used for each selected company. The company name is appended automatically.</p>
                <textarea
                  value={contactPrompt}
                  onChange={(e) => setContactPrompt(e.target.value)}
                  className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none font-mono text-sm"
                  rows={5}
                  placeholder="Enter the full agent instructions..."
                />
              </div>

              <div className="flex justify-end pt-6">
                <button
                  onClick={handleDiscovery}
                  disabled={loading}
                  className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition transform hover:scale-105 shadow-lg"
                >
                  {loading ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Discovering...
                    </span>
                  ) : '🚀 Start Discovery'}
                </button>
              </div>
            </div>
          </div>
      )}

      {step === 'companies' && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">Step 2: Select Target Companies</h2>
            <p className="text-gray-600 text-sm mt-1">Choose companies to find contacts for</p>
          </div>
          
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => setStep('setup')}
              className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
            >
              ← Back
            </button>
          </div>

          <SimpleCompanyList
            companies={companies}
            selectedCompanies={selectedCompanies}
            onToggleCompany={toggleCompany}
            onSelectAll={() => setSelectedCompanies(new Set(companies.map(c => c.name)))}
            onClearAll={() => setSelectedCompanies(new Set())}
          />

          {selectedCompanies.size > 0 && (
            <div className="flex justify-end mt-6">
              <button
                onClick={handleContactDiscovery}
                disabled={loading}
                className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition transform hover:scale-105 shadow-lg"
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Finding Contacts...
                  </span>
                ) : `🔍 Find Contacts for ${selectedCompanies.size} Companies`}
              </button>
            </div>
          )}
        </div>
      )}

      {step === 'contacts' && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">Step 3: Contacts Found</h2>
            <p className="text-gray-600 text-sm mt-1">Ready to reach out to decision makers</p>
          </div>
          
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => setStep('companies')}
              className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
            >
              ← Back to Companies
            </button>
          </div>

          <SimpleContactList contacts={contacts} />

          <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
            <h3 className="font-bold text-gray-900 mb-3">📥 Export Your Results</h3>
            <p className="text-sm text-gray-600 mb-4">Download your research data for CRM import or further analysis.</p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  const data = { 
                    companies: Array.from(selectedCompanies).map(name => 
                      companies.find(c => c.name === name)
                    ), 
                    contacts,
                    exportDate: new Date().toISOString(),
                    discoveryPrompt,
                    contactPrompt
                  };
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `zebra-hunt-${new Date().toISOString().split('T')[0]}.json`;
                  a.click();
                }}
                className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition shadow"
              >
                💾 Download JSON
              </button>
              <button
                onClick={() => setStep('setup')}
                className="px-6 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition shadow"
              >
                🔄 New Search
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}