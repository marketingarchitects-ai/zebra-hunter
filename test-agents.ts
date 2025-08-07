import { discoverCompanies, findContacts } from './lib/agents-simple';

async function test() {
  console.log('Testing company discovery...');
  
  const companies = await discoverCompanies({
    industries: ['SaaS', 'FinTech'],
    technologies: ['AI', 'Machine Learning'],
    companySize: '50-200 employees',
  });
  
  console.log('Found companies:', companies);
  
  if (companies.companies.length > 0) {
    console.log('\nTesting contact discovery...');
    const companyNames = companies.companies.slice(0, 2).map(c => c.name);
    const contacts = await findContacts(companyNames);
    console.log('Found contacts:', contacts);
  }
}

test().catch(console.error);