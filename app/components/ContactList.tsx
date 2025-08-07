'use client';

import { useState } from 'react';
import { type Contact } from '@/lib/types';

interface ContactListProps {
  contacts: Contact[];
  loading?: boolean;
  error?: string;
  groupByCompany?: boolean;
}

interface ContactsByCompany {
  [companyName: string]: Contact[];
}

export default function ContactList({
  contacts,
  loading = false,
  error,
  groupByCompany = true,
}: ContactListProps) {
  const [expandedCompanies, setExpandedCompanies] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'name' | 'title' | 'company'>('name');

  // Group contacts by company if requested
  const contactsByCompany: ContactsByCompany = groupByCompany 
    ? contacts.reduce((acc, contact) => {
        const companyName = contact.companyName || 'Unknown Company';
        if (!acc[companyName]) {
          acc[companyName] = [];
        }
        acc[companyName].push(contact);
        return acc;
      }, {} as ContactsByCompany)
    : { 'All Contacts': contacts };

  // Sort contacts within each company
  Object.keys(contactsByCompany).forEach(company => {
    contactsByCompany[company].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          const nameA = a.fullName || `${a.firstName} ${a.lastName}`;
          const nameB = b.fullName || `${b.firstName} ${b.lastName}`;
          return nameA.localeCompare(nameB);
        case 'title':
          return (a.jobTitle || '').localeCompare(b.jobTitle || '');
        case 'company':
          return (a.companyName || '').localeCompare(b.companyName || '');
        default:
          return 0;
      }
    });
  });

  const toggleCompanyExpansion = (companyName: string) => {
    const newExpanded = new Set(expandedCompanies);
    if (newExpanded.has(companyName)) {
      newExpanded.delete(companyName);
    } else {
      newExpanded.add(companyName);
    }
    setExpandedCompanies(newExpanded);
  };

  const getSeniorityBadgeColor = (seniority?: string) => {
    switch (seniority) {
      case 'c-level':
      case 'founder':
        return 'bg-purple-100 text-purple-800';
      case 'vp':
      case 'svp':
        return 'bg-red-100 text-red-800';
      case 'director':
        return 'bg-orange-100 text-orange-800';
      case 'senior':
        return 'bg-blue-100 text-blue-800';
      case 'mid':
        return 'bg-green-100 text-green-800';
      case 'entry':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Finding contacts...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error finding contacts</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (contacts.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No contacts found</h3>
          <p className="mt-1 text-sm text-gray-500">Select companies first to find their contacts.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">
            Contacts Found ({contacts.length})
          </h3>
          
          {/* Sort Controls */}
          <div className="flex items-center space-x-4">
            <label className="text-sm text-gray-600">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'title' | 'company')}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="name">Name</option>
              <option value="title">Job Title</option>
              <option value="company">Company</option>
            </select>
          </div>
        </div>
      </div>

      {/* Contact Groups */}
      <div className="divide-y divide-gray-200">
        {Object.entries(contactsByCompany).map(([companyName, companyContacts]) => (
          <div key={companyName}>
            {groupByCompany && Object.keys(contactsByCompany).length > 1 && (
              <div className="px-6 py-3 bg-gray-50 border-b border-gray-100">
                <button
                  onClick={() => toggleCompanyExpansion(companyName)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <h4 className="font-medium text-gray-900">
                    {companyName} ({companyContacts.length})
                  </h4>
                  <svg
                    className={`w-4 h-4 transition-transform ${
                      expandedCompanies.has(companyName) ? 'rotate-90' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
            
            {/* Show contacts if not grouped or if company is expanded */}
            <div className={
              !groupByCompany || 
              !expandedCompanies.size || 
              expandedCompanies.has(companyName) || 
              Object.keys(contactsByCompany).length === 1
                ? 'block' 
                : 'hidden'
            }>
              {companyContacts.map((contact, index) => {
                const fullName = contact.fullName || `${contact.firstName} ${contact.lastName}`;
                
                return (
                  <div key={contact.id || `${companyName}-${index}`} className="px-6 py-4 hover:bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3">
                          <h5 className="text-lg font-medium text-gray-900">
                            {fullName}
                          </h5>
                          {contact.seniority && (
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSeniorityBadgeColor(contact.seniority)}`}>
                              {contact.seniority}
                            </span>
                          )}
                        </div>
                        
                        {contact.jobTitle && (
                          <p className="mt-1 text-sm text-gray-600">{contact.jobTitle}</p>
                        )}
                        
                        {!groupByCompany && contact.companyName && (
                          <p className="mt-1 text-sm text-gray-500">{contact.companyName}</p>
                        )}
                        
                        {contact.department && (
                          <p className="mt-1 text-xs text-gray-500">Department: {contact.department}</p>
                        )}
                        
                        {contact.bio && (
                          <p className="mt-2 text-sm text-gray-600 line-clamp-2">{contact.bio}</p>
                        )}
                        
                        {/* Contact Information */}
                        <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-500">
                          {contact.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              className="flex items-center text-blue-600 hover:text-blue-800"
                            >
                              <svg className="mr-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                              {contact.email}
                            </a>
                          )}
                          
                          {contact.phone && (
                            <a
                              href={`tel:${contact.phone}`}
                              className="flex items-center text-green-600 hover:text-green-800"
                            >
                              <svg className="mr-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              {contact.phone}
                            </a>
                          )}
                          
                          {contact.location?.city && (
                            <span className="flex items-center">
                              <svg className="mr-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                              {contact.location.city}{contact.location.state && `, ${contact.location.state}`}
                            </span>
                          )}
                        </div>
                        
                        {/* Social Media Links */}
                        {contact.socialMedia && (
                          <div className="mt-3 flex space-x-4">
                            {contact.socialMedia.linkedin && (
                              <a
                                href={contact.socialMedia.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-xs"
                              >
                                LinkedIn
                              </a>
                            )}
                            {contact.socialMedia.twitter && (
                              <a
                                href={contact.socialMedia.twitter}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-400 hover:text-blue-600 text-xs"
                              >
                                Twitter
                              </a>
                            )}
                            {contact.socialMedia.github && (
                              <a
                                href={contact.socialMedia.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-700 hover:text-gray-900 text-xs"
                              >
                                GitHub
                              </a>
                            )}
                          </div>
                        )}
                        
                        {/* Expertise Tags */}
                        {contact.expertise && contact.expertise.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1">
                            {contact.expertise.slice(0, 5).map((skill, skillIndex) => (
                              <span
                                key={skillIndex}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800"
                              >
                                {skill}
                              </span>
                            ))}
                            {contact.expertise.length > 5 && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">
                                +{contact.expertise.length - 5} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      
                      {/* Contact Source */}
                      <div className="flex-shrink-0 ml-4">
                        {contact.contactSource && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            {contact.contactSource}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}