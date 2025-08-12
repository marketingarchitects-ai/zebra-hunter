'use client';

import { type Contact } from '@/lib/agents-simple';

interface SimpleContactListProps {
  contacts: Contact[];
}

export default function SimpleContactList({ contacts }: SimpleContactListProps) {
  if (contacts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No contacts found.</p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4">
        <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold rounded-lg text-sm">
          {contacts.length} contacts found
        </span>
      </div>
      <div className="grid md:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-2">
        {contacts.map((contact, index) => (
          <div
            key={index}
            className="p-5 bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-blue-600 font-bold text-lg">
                  {contact.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2)}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900">{contact.name}</h3>
                <p className="text-sm text-gray-600 font-medium">{contact.title}</p>
                <p className="text-sm text-gray-500">@ {contact.company}</p>
                <div className="mt-3 space-y-1">
                  {contact.email !== "Not found" && contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                    >
                      <span className="mr-1">📧</span> {contact.email}
                    </a>
                  )}
                  {contact.linkedin !== "Not found" && contact.linkedin && (
                    <a
                      href={contact.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center text-sm text-blue-600 hover:text-blue-800"
                    >
                      <span className="mr-1">💼</span> LinkedIn Profile
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}