'use client';

import { useState } from 'react';
import { type Company, type Contact } from '@/lib/agents-simple';

export default function SimpleZebraHunter() {
  const [step, setStep] = useState<'setup' | 'companies' | 'contacts'>('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  // Form data
  const [industries, setIndustries] = useState('SaaS, FinTech, Healthcare IT');
  const [technologies, setTechnologies] = useState('AI, Machine Learning, Cloud');
  const [companySize, setCompanySize] = useState('50-500 employees');
  const [locations, setLocations] = useState('United States');
  const [discoveryPrompt, setDiscoveryPrompt] = useState('');
  const [contactPrompt, setContactPrompt] = useState('');
  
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
          criteria: {
            industries: industries.split(',').map(s => s.trim()).filter(Boolean),
            technologies: technologies.split(',').map(s => s.trim()).filter(Boolean),
            companySize,
            locations: locations.split(',').map(s => s.trim()).filter(Boolean),
          },
          customPrompt: discoveryPrompt || undefined,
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
          customPrompt: contactPrompt || undefined,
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
        
        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg">
            <p className="text-red-800 font-medium">Error</p>
            <p className="text-red-700 text-sm mt-1">{error}</p>
          </div>
        )}

        {step === 'setup' && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900">Step 1: Configure Your Hunt</h2>
              <p className="text-gray-600 text-sm mt-1">Define your ideal customer profile</p>
            </div>
            
            <div className="space-y-6">
              
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🏢 Industries
                  </label>
                  <input
                    type="text"
                    value={industries}
                    onChange={(e) => setIndustries(e.target.value)}
                    className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="SaaS, FinTech, Healthcare IT"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    💡 Technologies
                  </label>
                  <input
                    type="text"
                    value={technologies}
                    onChange={(e) => setTechnologies(e.target.value)}
                    className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="AI, Machine Learning, Cloud"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    👥 Company Size
                  </label>
                  <input
                    type="text"
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="50-500 employees"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    📍 Locations
                  </label>
                  <input
                    type="text"
                    value={locations}
                    onChange={(e) => setLocations(e.target.value)}
                    className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="United States, Europe"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🎯 Custom Discovery Prompt (optional)
                  </label>
                  <textarea
                    value={discoveryPrompt}
                    onChange={(e) => setDiscoveryPrompt(e.target.value)}
                    className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                    rows={3}
                    placeholder="Customize how the AI searches for companies..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🔍 Custom Contact Prompt (optional)
                  </label>
                  <textarea
                    value={contactPrompt}
                    onChange={(e) => setContactPrompt(e.target.value)}
                    className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                    rows={3}
                    placeholder="Customize how the AI searches for contacts..."
                  />
                </div>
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
              onClick={() => setSelectedCompanies(new Set(companies.map(c => c.name)))}
              className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
            >
              ✓ Select All
            </button>
            <button
              onClick={() => setSelectedCompanies(new Set())}
              className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
            >
              ✗ Clear All
            </button>
            <button
              onClick={() => setStep('setup')}
              className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
            >
              ← Back
            </button>
            {selectedCompanies.size > 0 && (
              <div className="ml-auto">
                <span className="px-4 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg">
                  {selectedCompanies.size} selected
                </span>
              </div>
            )}
          </div>

          {companies.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No companies found. Try adjusting your criteria.</p>
            </div>
          ) : (
            <div className="grid gap-4 max-h-96 overflow-y-auto pr-2">
              {companies.map((company) => (
                <div
                  key={company.name}
                  className={`p-5 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
                    selectedCompanies.has(company.name) 
                      ? 'bg-blue-50 border-blue-400 shadow-md' 
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => toggleCompany(company.name)}
                >
                  <div className="flex items-start gap-4">
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        checked={selectedCompanies.has(company.name)}
                        onChange={() => {}}
                        className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-900">{company.name}</h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-600">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          {company.industry}
                        </span>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {company.employeeCount}
                        </span>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          {company.location}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mt-2 line-clamp-2">{company.description}</p>
                      {company.website && (
                        <a href={company.website} target="_blank" rel="noopener noreferrer" 
                           className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-2">
                          <span>Visit Website →</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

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

          {contacts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No contacts found.</p>
            </div>
          ) : (
            <div>
              <div className="mb-4">
                <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold rounded-lg text-sm">
                  {contacts.length} contacts found
                </span>
              </div>
              <div className="grid md:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-2">
                {contacts.map((contact, index) => (
                  <div key={index} className="p-5 bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 font-bold text-lg">
                          {contact.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900">{contact.name}</h3>
                        <p className="text-sm text-gray-600 font-medium">{contact.title}</p>
                        <p className="text-sm text-gray-500">@ {contact.company}</p>
                        <div className="mt-3 space-y-1">
                          {contact.email !== 'Not found' && contact.email && (
                            <a href={`mailto:${contact.email}`} className="flex items-center text-sm text-blue-600 hover:text-blue-800">
                              <span className="mr-1">📧</span> {contact.email}
                            </a>
                          )}
                          {contact.linkedin !== 'Not found' && contact.linkedin && (
                            <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" 
                               className="flex items-center text-sm text-blue-600 hover:text-blue-800">
                              <span className="mr-1">💼</span> LinkedIn Profile
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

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
                    criteria: {
                      industries: industries.split(',').map(s => s.trim()),
                      technologies: technologies.split(',').map(s => s.trim()),
                      companySize,
                      locations: locations.split(',').map(s => s.trim())
                    }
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