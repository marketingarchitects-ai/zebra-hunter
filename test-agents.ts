import { discoverCompanies, findContacts } from './lib/agents-simple';

async function test() {
  console.log('Testing company discovery...');
  
  const discoveryPrompt = `You are a company discovery specialist. Find 5 B2B SaaS companies.`;
  const companies = await discoverCompanies(discoveryPrompt);
  
  console.log('Found companies:', companies);
  
  if (companies.companies.length > 0) {
    console.log('\nTesting contact discovery...');
    const companyNames = companies.companies.slice(0, 2).map(c => c.name);
    const contactPrompt = `Find 2 marketing leaders with LinkedIn and email if available.`;
    const contacts = await findContacts(companyNames, contactPrompt);
    console.log('Found contacts:', contacts);
  }
}

test().catch(console.error);