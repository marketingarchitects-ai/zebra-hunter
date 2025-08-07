'use client';

import { useState, useEffect } from 'react';
import { type CompanyProfile } from '@/lib/types';

interface CompanyListProps {
  companies: CompanyProfile[];
  loading?: boolean;
  error?: string;
  onSelectionChange?: (selectedCompanies: CompanyProfile[]) => void;
  selectedCompanies?: CompanyProfile[];
  showSelection?: boolean;
}

export default function CompanyList({
  companies,
  loading = false,
  error,
  onSelectionChange,
  selectedCompanies = [],
  showSelection = true,
}: CompanyListProps) {
  const [internalSelection, setInternalSelection] = useState<string[]>([]);

  // Initialize selection with passed selected companies
  useEffect(() => {
    if (selectedCompanies.length > 0) {
      setInternalSelection(selectedCompanies.map(c => c.id || '').filter(Boolean));
    }
  }, [selectedCompanies]);

  const handleCompanyToggle = (company: CompanyProfile, checked: boolean) => {
    if (!company.id) return;

    const newSelection = checked
      ? [...internalSelection, company.id]
      : internalSelection.filter(id => id !== company.id);

    setInternalSelection(newSelection);

    // Notify parent of selection change
    if (onSelectionChange) {
      const selectedCompanyObjects = companies.filter(c => 
        c.id && newSelection.includes(c.id)
      );
      onSelectionChange(selectedCompanyObjects);
    }
  };

  const handleSelectAll = () => {
    const allIds = companies.map(c => c.id).filter(Boolean) as string[];
    setInternalSelection(allIds);
    
    if (onSelectionChange) {
      onSelectionChange(companies);
    }
  };

  const handleSelectNone = () => {
    setInternalSelection([]);
    if (onSelectionChange) {
      onSelectionChange([]);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Discovering companies...</span>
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
              <h3 className="text-sm font-medium text-red-800">Error discovering companies</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (companies.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
            <path d="M34 40h10v-4a6 6 0 00-10.712-3.714M34 40H14m20 0v-4a9.971 9.971 0 00-.712-3.714M14 40H4v-4a6 6 0 0110.713-3.714M14 40v-4c0-1.313.253-2.566.713-3.714m0 0A9.971 9.971 0 0124 24c5.523 0 10 4.477 10 10.001v.001" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No companies found</h3>
          <p className="mt-1 text-sm text-gray-500">Try adjusting your search criteria to find companies.</p>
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
            Discovered Companies ({companies.length})
          </h3>
          {showSelection && companies.length > 0 && (
            <div className="flex space-x-2">
              <button
                onClick={handleSelectAll}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Select All
              </button>
              <span className="text-gray-300">|</span>
              <button
                onClick={handleSelectNone}
                className="text-sm text-gray-600 hover:text-gray-800 font-medium"
              >
                Select None
              </button>
              {internalSelection.length > 0 && (
                <>
                  <span className="text-gray-300">|</span>
                  <span className="text-sm text-gray-600">
                    {internalSelection.length} selected
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Company List */}
      <div className="divide-y divide-gray-200">
        {companies.map((company) => {
          const isSelected = Boolean(company.id && internalSelection.includes(company.id));
          
          return (
            <div key={company.id || company.name} className="px-6 py-4 hover:bg-gray-50">
              <div className="flex items-start space-x-3">
                {showSelection && (
                  <div className="flex-shrink-0 pt-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => handleCompanyToggle(company, e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                  </div>
                )}
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-medium text-gray-900 truncate">
                      {company.website ? (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-blue-600"
                        >
                          {company.name}
                        </a>
                      ) : (
                        company.name
                      )}
                    </h4>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      {company.industry && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {company.industry}
                        </span>
                      )}
                      {company.size && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {company.size}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {company.description && (
                    <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                      {company.description}
                    </p>
                  )}
                  
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                    {company.location?.city && (
                      <span className="flex items-center">
                        <svg className="mr-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {company.location.city}{company.location.state && `, ${company.location.state}`}
                      </span>
                    )}
                    
                    {company.funding?.stage && (
                      <span className="flex items-center">
                        <svg className="mr-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                        </svg>
                        {company.funding.stage}
                      </span>
                    )}
                    
                    {company.technologies && company.technologies.length > 0 && (
                      <span className="flex items-center">
                        <svg className="mr-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                        </svg>
                        {company.technologies.slice(0, 3).join(', ')}
                        {company.technologies.length > 3 && ` +${company.technologies.length - 3} more`}
                      </span>
                    )}
                  </div>
                  
                  {company.socialMedia && (
                    <div className="mt-2 flex space-x-3">
                      {company.socialMedia.linkedin && (
                        <a
                          href={company.socialMedia.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 text-xs"
                        >
                          LinkedIn
                        </a>
                      )}
                      {company.socialMedia.twitter && (
                        <a
                          href={company.socialMedia.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:text-blue-600 text-xs"
                        >
                          Twitter
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}