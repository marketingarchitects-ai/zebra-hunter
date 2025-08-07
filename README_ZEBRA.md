# Zebra Hunter - AI-Powered Company & Contact Discovery

## Quick Start

1. **Set up your OpenAI API key:**
   - Edit `.env.local` and add your OpenAI API key
   ```
   OPENAI_API_KEY=sk-...
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Open the app:**
   - Navigate to http://localhost:3000

## How to Use

### Step 1: Setup Search Criteria
- Enter industries (e.g., "SaaS", "Healthcare", "FinTech")
- Set company size range (50-500 employees recommended)
- Add technologies they might use (e.g., "AI", "Cloud", "React")
- Specify funding stages (Series A, Series B, etc.)
- Add locations if targeting specific regions
- **Customize AI Prompts**: Edit the discovery and contact prompts to match your specific "zebra" criteria

### Step 2: Discover Companies
- Click "Start Discovery" to find matching companies
- The AI will search the web and compile a list
- Review the discovered companies with details about:
  - Industry and business model
  - Employee count and funding
  - Technologies used
  - Location and website

### Step 3: Select Companies
- Check the companies you're interested in
- Use "Select All" or individually select
- Click "Find Contacts" to proceed

### Step 4: View Contacts
- The AI will find 2-4 decision makers per company
- View contact details including:
  - Name and job title
  - LinkedIn profiles
  - Professional background
  - Department and seniority

## Data Storage

All data is stored locally in JSON files under the `data/` directory:
- `data/sessions/` - Research sessions
- `data/companies/` - Discovered companies
- `data/contacts/` - Found contacts
- `data/criteria/` - Search criteria

## Models Used

- **o4-mini**: For reasoning-heavy tasks (company discovery)
- **gpt-4.1-mini**: For faster tasks (contact finding)

## Tips for Best Results

1. **Be Specific with Industries**: Instead of "Technology", use "B2B SaaS" or "Healthcare IT"
2. **Use Multiple Search Terms**: The more specific criteria, the better the results
3. **Customize Prompts**: Edit the AI prompts to match your ideal customer profile
4. **Start Small**: Test with 5-10 companies before scaling to 50-100

## Troubleshooting

- **No results found**: Try broadening your search criteria
- **API errors**: Check your OpenAI API key and rate limits
- **Missing contacts**: Some smaller companies may have limited public information

## Export Data

Data is automatically saved as JSON files in the `data/` directory. You can:
- Open these files directly
- Import into a CRM
- Convert to CSV using any JSON-to-CSV tool