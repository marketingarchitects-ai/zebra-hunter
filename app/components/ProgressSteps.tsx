'use client';

interface ProgressStepsProps {
  currentStep: 'setup' | 'companies' | 'contacts';
}

export default function ProgressSteps({ currentStep }: ProgressStepsProps) {
  const progressSteps = [
    {
      id: "setup",
      name: "Setup Search",
      status:
        currentStep === "setup"
          ? "current"
          : currentStep === "companies" || currentStep === "contacts"
          ? "complete"
          : "upcoming",
    },
    {
      id: "companies",
      name: "Select Companies",
      status: 
        currentStep === "companies" 
          ? "current" 
          : currentStep === "contacts" 
          ? "complete" 
          : "upcoming",
    },
    { 
      id: "contacts", 
      name: "View Contacts", 
      status: currentStep === "contacts" ? "current" : "upcoming" 
    },
  ] as const;

  return (
    <div className="mb-8">
      <nav aria-label="Progress">
        <ol className="flex items-center justify-center space-x-4">
          {progressSteps.map((s) => (
            <li key={s.id} className="flex items-center">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                  s.status === "complete"
                    ? "bg-blue-600 border-blue-600 text-white"
                    : s.status === "current"
                    ? "border-blue-600 text-blue-600"
                    : "border-gray-300 text-gray-300"
                }`}
              >
                {s.status === "complete" ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <span className="text-sm font-medium">
                    {s.id === "setup" ? "1" : s.id === "companies" ? "2" : "3"}
                  </span>
                )}
              </div>
              <span
                className={`ml-2 text-sm font-medium ${
                  s.status === "current"
                    ? "text-blue-600"
                    : s.status === "complete"
                    ? "text-gray-900"
                    : "text-gray-500"
                }`}
              >
                {s.name}
              </span>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}