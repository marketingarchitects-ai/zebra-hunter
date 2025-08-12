"use client";

import { useState } from "react";
import { type Company, type Contact } from "@/lib/agents-simple";
import ErrorDisplay from "./components/ErrorDisplay";
import ProgressSteps from "./components/ProgressSteps";
import SimpleCompanyList from "./components/SimpleCompanyList";
import SimpleContactList from "./components/SimpleContactList";

export default function ZebraHunter() {
  const [step, setStep] = useState<"setup" | "companies" | "contacts">(
    "setup"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const [discoveryPrompt, setDiscoveryPrompt] = useState(
    `You are a company discovery specialist with access to web search.

Find 25 high-growth B2B SaaS companies that:
- Are in industries like FinTech, Healthcare IT, or Marketing Tech
- Use AI, Machine Learning, or Cloud technologies  
- Have 50-500 employees
- Recently raised funding or launched new products

Use multiple searches with different keywords to find all 25 companies.
Return structured data with: name, website, industry, employeeCount, location, description`
  );

  const [contactPrompt, setContactPrompt] = useState(
    `You are a contact discovery specialist with access to web search.

Find 2-4 key decision makers (Marketing Directors, VPs, CMOs, Growth Leaders).
Return structured data with: name, title, company, linkedin, email`
  );

  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<Set<string>>(new Set());
  const [contacts, setContacts] = useState<Contact[]>([]);


  const handleDiscovery = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/discover-simple", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: discoveryPrompt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to discover companies");
      setCompanies(result.companies || []);
      setSelectedCompanies(new Set());
      setStep("companies");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to discover companies");
    } finally {
      setLoading(false);
    }
  };

  const handleContactDiscovery = async () => {
    setLoading(true);
    setError("");
    try {
      const selectedNames = companies
        .filter((c) => selectedCompanies.has(c.name))
        .map((c) => c.name);

      const response = await fetch("/api/contacts-simple", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyNames: selectedNames, prompt: contactPrompt }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to find contacts");
      setContacts(result.contacts || []);
      setStep("contacts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to find contacts");
    } finally {
      setLoading(false);
    }
  };

  const toggleCompany = (name: string) => {
    const next = new Set(selectedCompanies);
    if (next.has(name)) next.delete(name); else next.add(name);
    setSelectedCompanies(next);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Zebra Hunter</h1>
          <p className="text-gray-600">Play with agent prompts to discover companies and contacts</p>
        </div>

        <ProgressSteps currentStep={step} />

        {error && <ErrorDisplay error={error} onDismiss={() => setError("")} />}

        {step === "setup" && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Configure Agent Instructions</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Company Discovery Agent Instructions
                </label>
                <textarea
                  value={discoveryPrompt}
                  onChange={(e) => setDiscoveryPrompt(e.target.value)}
                  className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none font-mono text-sm"
                  rows={10}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Contact Discovery Agent Instructions
                </label>
                <textarea
                  value={contactPrompt}
                  onChange={(e) => setContactPrompt(e.target.value)}
                  className="w-full px-4 py-3 text-gray-900 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none font-mono text-sm"
                  rows={5}
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleDiscovery}
                  disabled={loading}
                  className="w-full md:w-auto px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {loading ? "Discovering..." : "Start Discovery"}
                </button>
              </div>
            </div>
          </div>
        )}

        {step === "companies" && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Select Target Companies</h2>
              <p className="text-gray-600 text-sm mt-1">Choose companies to find contacts for</p>
            </div>

            <div className="flex gap-3 mb-6">
              <button
                onClick={() => setStep("setup")}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
              >
                ← Back
              </button>
            </div>

            <SimpleCompanyList
              companies={companies}
              selectedCompanies={selectedCompanies}
              onToggleCompany={toggleCompany}
              onSelectAll={() => setSelectedCompanies(new Set(companies.map((c) => c.name)))}
              onClearAll={() => setSelectedCompanies(new Set())}
            />

            {selectedCompanies.size > 0 && (
              <div className="flex justify-end mt-6">
                <button
                  onClick={handleContactDiscovery}
                  disabled={loading}
                  className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {loading
                    ? "Finding Contacts..."
                    : `Find Contacts for ${selectedCompanies.size} Companies`}
                </button>
              </div>
            )}
          </div>
        )}

        {step === "contacts" && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Contacts Found</h2>
              <p className="text-gray-600 text-sm mt-1">Ready to reach out to decision makers</p>
            </div>

            <div className="flex gap-3 mb-6">
              <button
                onClick={() => setStep("companies")}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition"
              >
                ← Back to Companies
              </button>
              <button
                onClick={() => setStep("setup")}
                className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition ml-auto"
              >
                New Search
              </button>
            </div>

            <SimpleContactList contacts={contacts} />
          </div>
        )}
      </div>
    </div>
  );
}
