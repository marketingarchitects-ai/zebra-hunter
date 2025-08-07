import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import {
  ResearchSessionSchema,
  CompanyProfileSchema,
  ContactSchema,
  SearchCriteriaSchema,
  type ResearchSession,
  type CompanyProfile,
  type Contact,
  type SearchCriteria,
} from './types';

// Storage configuration
const DATA_DIR = join(process.cwd(), 'data');
const SESSIONS_DIR = join(DATA_DIR, 'sessions');
const COMPANIES_DIR = join(DATA_DIR, 'companies');
const CONTACTS_DIR = join(DATA_DIR, 'contacts');
const CRITERIA_DIR = join(DATA_DIR, 'criteria');

/**
 * Simple file-based storage system for zebra hunting data
 */
export class ZebraStorage {
  constructor(private dataDir: string = DATA_DIR) {}

  /**
   * Initialize storage directories
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
      await fs.mkdir(SESSIONS_DIR, { recursive: true });
      await fs.mkdir(COMPANIES_DIR, { recursive: true });
      await fs.mkdir(CONTACTS_DIR, { recursive: true });
      await fs.mkdir(CRITERIA_DIR, { recursive: true });
      
      // Create .gitkeep files to maintain directory structure
      const keepFiles = [
        join(SESSIONS_DIR, '.gitkeep'),
        join(COMPANIES_DIR, '.gitkeep'),
        join(CONTACTS_DIR, '.gitkeep'),
        join(CRITERIA_DIR, '.gitkeep'),
      ];
      
      for (const keepFile of keepFiles) {
        try {
          await fs.access(keepFile);
        } catch {
          await fs.writeFile(keepFile, '');
        }
      }
    } catch (error) {
      throw new Error(`Failed to initialize storage: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Research Session Management
  
  /**
   * Save a research session
   */
  async saveSession(session: ResearchSession): Promise<string> {
    try {
      const sessionId = session.id || uuidv4();
      const sessionWithId = {
        ...session,
        id: sessionId,
        updatedAt: new Date(),
      };
      
      // Validate the session
      const validatedSession = ResearchSessionSchema.parse(sessionWithId);
      
      const filePath = join(SESSIONS_DIR, `${sessionId}.json`);
      await fs.writeFile(filePath, JSON.stringify(validatedSession, null, 2));
      
      return sessionId;
    } catch (error) {
      throw new Error(`Failed to save session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load a research session
   */
  async loadSession(sessionId: string): Promise<ResearchSession | null> {
    try {
      const filePath = join(SESSIONS_DIR, `${sessionId}.json`);
      const data = await fs.readFile(filePath, 'utf-8');
      const session = JSON.parse(data);
      
      // Parse dates
      session.createdAt = new Date(session.createdAt);
      session.updatedAt = new Date(session.updatedAt);
      if (session.progress?.lastSearchDate) {
        session.progress.lastSearchDate = new Date(session.progress.lastSearchDate);
      }
      
      return ResearchSessionSchema.parse(session);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return null;
      }
      throw new Error(`Failed to load session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * List all research sessions
   */
  async listSessions(): Promise<ResearchSession[]> {
    try {
      const files = await fs.readdir(SESSIONS_DIR);
      const sessionFiles = files.filter(file => file.endsWith('.json') && file !== '.gitkeep');
      
      const sessions: ResearchSession[] = [];
      for (const file of sessionFiles) {
        const sessionId = file.replace('.json', '');
        const session = await this.loadSession(sessionId);
        if (session) {
          sessions.push(session);
        }
      }
      
      // Sort by most recently updated
      return sessions.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    } catch (error) {
      throw new Error(`Failed to list sessions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a research session
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      const filePath = join(SESSIONS_DIR, `${sessionId}.json`);
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return false;
      }
      throw new Error(`Failed to delete session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Company Profile Management
  
  /**
   * Save a company profile
   */
  async saveCompany(company: CompanyProfile): Promise<string> {
    try {
      const companyId = company.id || uuidv4();
      const companyWithId = {
        ...company,
        id: companyId,
        lastUpdated: new Date(),
      };
      
      const validatedCompany = CompanyProfileSchema.parse(companyWithId);
      
      const filePath = join(COMPANIES_DIR, `${companyId}.json`);
      await fs.writeFile(filePath, JSON.stringify(validatedCompany, null, 2));
      
      return companyId;
    } catch (error) {
      throw new Error(`Failed to save company: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load a company profile
   */
  async loadCompany(companyId: string): Promise<CompanyProfile | null> {
    try {
      const filePath = join(COMPANIES_DIR, `${companyId}.json`);
      const data = await fs.readFile(filePath, 'utf-8');
      const company = JSON.parse(data);
      
      company.lastUpdated = new Date(company.lastUpdated);
      
      return CompanyProfileSchema.parse(company);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return null;
      }
      throw new Error(`Failed to load company: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search companies by name or other criteria
   */
  async searchCompanies(query: {
    name?: string;
    industry?: string;
    location?: string;
    fundingStage?: string;
  }): Promise<CompanyProfile[]> {
    try {
      const files = await fs.readdir(COMPANIES_DIR);
      const companyFiles = files.filter(file => file.endsWith('.json') && file !== '.gitkeep');
      
      const companies: CompanyProfile[] = [];
      for (const file of companyFiles) {
        const companyId = file.replace('.json', '');
        const company = await this.loadCompany(companyId);
        if (company) {
          // Simple text-based filtering
          let matches = true;
          
          if (query.name && !company.name.toLowerCase().includes(query.name.toLowerCase())) {
            matches = false;
          }
          
          if (query.industry && company.industry && !company.industry.toLowerCase().includes(query.industry.toLowerCase())) {
            matches = false;
          }
          
          if (query.location && company.location?.city && !company.location.city.toLowerCase().includes(query.location.toLowerCase())) {
            matches = false;
          }
          
          if (query.fundingStage && company.funding?.stage && company.funding.stage !== query.fundingStage) {
            matches = false;
          }
          
          if (matches) {
            companies.push(company);
          }
        }
      }
      
      return companies.sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
    } catch (error) {
      throw new Error(`Failed to search companies: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Contact Management
  
  /**
   * Save a contact
   */
  async saveContact(contact: Contact): Promise<string> {
    try {
      const contactId = contact.id || uuidv4();
      const contactWithId = {
        ...contact,
        id: contactId,
        lastUpdated: new Date(),
      };
      
      const validatedContact = ContactSchema.parse(contactWithId);
      
      const filePath = join(CONTACTS_DIR, `${contactId}.json`);
      await fs.writeFile(filePath, JSON.stringify(validatedContact, null, 2));
      
      return contactId;
    } catch (error) {
      throw new Error(`Failed to save contact: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load a contact
   */
  async loadContact(contactId: string): Promise<Contact | null> {
    try {
      const filePath = join(CONTACTS_DIR, `${contactId}.json`);
      const data = await fs.readFile(filePath, 'utf-8');
      const contact = JSON.parse(data);
      
      contact.lastUpdated = new Date(contact.lastUpdated);
      
      return ContactSchema.parse(contact);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return null;
      }
      throw new Error(`Failed to load contact: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search contacts by company or other criteria
   */
  async searchContacts(query: {
    companyId?: string;
    companyName?: string;
    jobTitle?: string;
    name?: string;
  }): Promise<Contact[]> {
    try {
      const files = await fs.readdir(CONTACTS_DIR);
      const contactFiles = files.filter(file => file.endsWith('.json') && file !== '.gitkeep');
      
      const contacts: Contact[] = [];
      for (const file of contactFiles) {
        const contactId = file.replace('.json', '');
        const contact = await this.loadContact(contactId);
        if (contact) {
          let matches = true;
          
          if (query.companyId && contact.companyId !== query.companyId) {
            matches = false;
          }
          
          if (query.companyName && contact.companyName && !contact.companyName.toLowerCase().includes(query.companyName.toLowerCase())) {
            matches = false;
          }
          
          if (query.jobTitle && contact.jobTitle && !contact.jobTitle.toLowerCase().includes(query.jobTitle.toLowerCase())) {
            matches = false;
          }
          
          if (query.name) {
            const fullName = contact.fullName || `${contact.firstName} ${contact.lastName}`;
            if (!fullName.toLowerCase().includes(query.name.toLowerCase())) {
              matches = false;
            }
          }
          
          if (matches) {
            contacts.push(contact);
          }
        }
      }
      
      return contacts.sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime());
    } catch (error) {
      throw new Error(`Failed to search contacts: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Search Criteria Management
  
  /**
   * Save search criteria
   */
  async saveCriteria(criteria: SearchCriteria): Promise<string> {
    try {
      const criteriaId = criteria.id || uuidv4();
      const criteriaWithId = {
        ...criteria,
        id: criteriaId,
        lastUsed: new Date(),
      };
      
      const validatedCriteria = SearchCriteriaSchema.parse(criteriaWithId);
      
      const filePath = join(CRITERIA_DIR, `${criteriaId}.json`);
      await fs.writeFile(filePath, JSON.stringify(validatedCriteria, null, 2));
      
      return criteriaId;
    } catch (error) {
      throw new Error(`Failed to save criteria: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load search criteria
   */
  async loadCriteria(criteriaId: string): Promise<SearchCriteria | null> {
    try {
      const filePath = join(CRITERIA_DIR, `${criteriaId}.json`);
      const data = await fs.readFile(filePath, 'utf-8');
      const criteria = JSON.parse(data);
      
      criteria.createdAt = new Date(criteria.createdAt);
      if (criteria.lastUsed) {
        criteria.lastUsed = new Date(criteria.lastUsed);
      }
      
      return SearchCriteriaSchema.parse(criteria);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return null;
      }
      throw new Error(`Failed to load criteria: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * List all search criteria
   */
  async listCriteria(): Promise<SearchCriteria[]> {
    try {
      const files = await fs.readdir(CRITERIA_DIR);
      const criteriaFiles = files.filter(file => file.endsWith('.json') && file !== '.gitkeep');
      
      const criteriaList: SearchCriteria[] = [];
      for (const file of criteriaFiles) {
        const criteriaId = file.replace('.json', '');
        const criteria = await this.loadCriteria(criteriaId);
        if (criteria) {
          criteriaList.push(criteria);
        }
      }
      
      return criteriaList.sort((a, b) => (b.lastUsed?.getTime() || 0) - (a.lastUsed?.getTime() || 0));
    } catch (error) {
      throw new Error(`Failed to list criteria: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Bulk Operations
  
  /**
   * Export all data to a single JSON file
   */
  async exportData(filePath: string): Promise<void> {
    try {
      const sessions = await this.listSessions();
      const companies = await this.searchCompanies({});
      const contacts = await this.searchContacts({});
      const criteria = await this.listCriteria();
      
      const exportData = {
        exportDate: new Date().toISOString(),
        sessions,
        companies,
        contacts,
        criteria,
      };
      
      await fs.writeFile(filePath, JSON.stringify(exportData, null, 2));
    } catch (error) {
      throw new Error(`Failed to export data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Import data from a JSON file
   */
  async importData(filePath: string): Promise<{
    sessionsImported: number;
    companiesImported: number;
    contactsImported: number;
    criteriaImported: number;
  }> {
    try {
      const data = await fs.readFile(filePath, 'utf-8');
      const importData = JSON.parse(data);
      
      let sessionsImported = 0;
      let companiesImported = 0;
      let contactsImported = 0;
      let criteriaImported = 0;
      
      // Import sessions
      if (importData.sessions) {
        for (const session of importData.sessions) {
          await this.saveSession(session);
          sessionsImported++;
        }
      }
      
      // Import companies
      if (importData.companies) {
        for (const company of importData.companies) {
          await this.saveCompany(company);
          companiesImported++;
        }
      }
      
      // Import contacts
      if (importData.contacts) {
        for (const contact of importData.contacts) {
          await this.saveContact(contact);
          contactsImported++;
        }
      }
      
      // Import criteria
      if (importData.criteria) {
        for (const criteria of importData.criteria) {
          await this.saveCriteria(criteria);
          criteriaImported++;
        }
      }
      
      return {
        sessionsImported,
        companiesImported,
        contactsImported,
        criteriaImported,
      };
    } catch (error) {
      throw new Error(`Failed to import data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Clean up old data based on age
   */
  async cleanup(options: {
    olderThanDays?: number;
    keepSessions?: boolean;
  } = {}): Promise<{
    sessionsDeleted: number;
    companiesDeleted: number;
    contactsDeleted: number;
    criteriaDeleted: number;
  }> {
    const { olderThanDays = 90, keepSessions = true } = options;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
    
    let sessionsDeleted = 0;
    let companiesDeleted = 0;
    let contactsDeleted = 0;
    let criteriaDeleted = 0;
    
    try {
      // Clean up sessions (if not keeping them)
      if (!keepSessions) {
        const sessions = await this.listSessions();
        for (const session of sessions) {
          if (session.updatedAt < cutoffDate) {
            await this.deleteSession(session.id);
            sessionsDeleted++;
          }
        }
      }
      
      // Clean up companies
      const companies = await this.searchCompanies({});
      for (const company of companies) {
        if (company.lastUpdated < cutoffDate) {
          const filePath = join(COMPANIES_DIR, `${company.id}.json`);
          await fs.unlink(filePath);
          companiesDeleted++;
        }
      }
      
      // Clean up contacts
      const contacts = await this.searchContacts({});
      for (const contact of contacts) {
        if (contact.lastUpdated < cutoffDate) {
          const filePath = join(CONTACTS_DIR, `${contact.id}.json`);
          await fs.unlink(filePath);
          contactsDeleted++;
        }
      }
      
      // Clean up criteria
      const criteria = await this.listCriteria();
      for (const criteriaItem of criteria) {
        const lastUsed = criteriaItem.lastUsed || criteriaItem.createdAt;
        if (lastUsed < cutoffDate) {
          const filePath = join(CRITERIA_DIR, `${criteriaItem.id}.json`);
          await fs.unlink(filePath);
          criteriaDeleted++;
        }
      }
      
      return {
        sessionsDeleted,
        companiesDeleted,
        contactsDeleted,
        criteriaDeleted,
      };
    } catch (error) {
      throw new Error(`Failed to cleanup data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

// Create a default storage instance
export const storage = new ZebraStorage();

// Initialize storage on import
storage.initialize().catch(console.error);

export default storage;