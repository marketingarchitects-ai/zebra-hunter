'use client';

import { type Company } from '@/lib/agents-simple';

interface SimpleCompanyListProps {
  companies: Company[];
  selectedCompanies: Set<string>;
  onToggleCompany: (name: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}

export default function SimpleCompanyList({
  companies,
  selectedCompanies,
  onToggleCompany,
  onSelectAll,
  onClearAll,
}: SimpleCompanyListProps) {
  if (companies.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No companies found. Try adjusting your prompts.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex gap-3 mb-6">
        <button
          onClick={onSelectAll}
          className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
        >
          ✓ Select All
        </button>
        <button
          onClick={onClearAll}
          className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
        >
          ✗ Clear All
        </button>
        {selectedCompanies.size > 0 && (
          <div className="ml-auto">
            <span className="px-4 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg">
              {selectedCompanies.size} selected
            </span>
          </div>
        )}
      </div>

      <div className="grid gap-4 max-h-96 overflow-y-auto pr-2">
        {companies.map((company) => (
          <div
            key={company.name}
            className={`p-5 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
              selectedCompanies.has(company.name)
                ? "bg-blue-50 border-blue-400 shadow-md"
                : "bg-white border-gray-200 hover:border-gray-300"
            }`}
            onClick={() => onToggleCompany(company.name)}
          >
            <div className="flex items-start gap-4">
              <div className="pt-1">
                <input
                  type="checkbox"
                  checked={selectedCompanies.has(company.name)}
                  readOnly
                  className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg text-gray-900">{company.name}</h3>
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-600">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    {company.industry}
                  </span>
                  {company.employeeCount && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {company.employeeCount}
                    </span>
                  )}
                  {company.location && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                      {company.location}
                    </span>
                  )}
                </div>
                {company.description && (
                  <p className="text-sm text-gray-700 mt-2 line-clamp-2">{company.description}</p>
                )}
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-2"
                  >
                    <span>Visit Website →</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}