# OpenAI Agents SDK Documentation for Zebra Hunting Project

> **Important Note**: This documentation uses the official OpenAI Agents SDK (`@openai/agents`). The models referenced (e.g., `gpt-4o`, `o3-mini`) should be verified with your OpenAI account for availability. Some models may require specific access or may be in preview.

## Project Overview

Building a two-phase research agent system:

1. **Phase 1**: Find 50-100 potential "zebra" clients through deep web research
    
2. **Phase 2**: Identify 2-4 key contacts per company (Marketing Directors, VPs) with contact info – run in parallel
    

## Table of Contents

1. [SDK Architecture Overview](https://chatgpt.com/c/6894c511-2ed8-8330-9309-26d2fa73713f#sdk-architecture-overview)
    
2. [Key Examples Analysis](https://chatgpt.com/c/6894c511-2ed8-8330-9309-26d2fa73713f#key-examples-analysis)
    
3. [Implementation Strategy](https://chatgpt.com/c/6894c511-2ed8-8330-9309-26d2fa73713f#implementation-strategy)
    
4. [Code Patterns and Best Practices](https://chatgpt.com/c/6894c511-2ed8-8330-9309-26d2fa73713f#code-patterns-and-best-practices)
    

---

## SDK Architecture Overview

### Core Components

#### 1. Agent Class

The fundamental building block – an AI-powered entity with specific instructions, tools, and output types. In TypeScript, instantiate an `Agent` with the desired configuration:

```typescript
import { Agent } from '@openai/agents';

const agent = new Agent({
    name: "AgentName",
    instructions: "Detailed instructions for the agent",
    model: "gpt-4o",  // e.g. use GPT-4o model (or 'o3-mini' for smaller tasks)
    tools: [ webSearchTool, customTool ],  // Optional tools (defined separately)
    outputType: MyOutputSchema  // Optional structured output (Zod schema or JSON schema)
});
```

#### 2. Runner (run function)

Executes agents with input and returns results. Use the `run` function (or the `Runner.run` if using the class interface) for synchronous calls, and enable streaming via options:

```typescript
import { run } from '@openai/agents';

// Standard execution – returns a RunResult with final output
const result = await run(agent, "input message");

// Streaming execution for real-time updates  
const streamResult = await run(agent, "input message", { stream: true });
for await (const event of streamResult) {
    // Process streaming events (partial outputs, tool calls, etc.)
    // Access current output with: streamResult.finalOutput
}
```

#### 3. Structured Data Models

Use TypeScript types or Zod schemas for type-safe data passing between agents. The SDK supports structured outputs via JSON schema or Zod:

```typescript
import { z } from 'zod';

const CompanyProfileSchema = z.object({
    name: z.string(),
    industry: z.string(),
    size_range: z.string(),
    website: z.string()
});
type CompanyProfile = z.infer<typeof CompanyProfileSchema>;
```

By specifying `outputType: CompanyProfileSchema` when creating an Agent, the agent will return data validated against this schema.

#### 4. Tracing and Monitoring

Built-in support for OpenAI platform tracing allows you to monitor agent runs. Use `withTrace` and custom spans for granular tracing:

```typescript
import { withTrace, withCustomSpan } from '@openai/agents';

await withTrace("Operation name", async () => {
    // Code to trace as a single operation
    await withCustomSpan("Sub-operation", async () => {
        // Nested span for detailed tracking
        // ... your code ...
    });
    // ... more code ...
});
```

All agent calls within `withTrace` will be grouped under one trace, and `withCustomSpan` defines a nested span in the trace for fine-grained monitoring.

### Multi-Agent Orchestration Patterns

Common patterns for coordinating multiple agents:

1. **Sequential Pipeline**: Agents process data in sequence (output of one feeds input of next).
    
2. **Parallel Execution**: Multiple agents or tasks operate simultaneously (use `Promise.all` for parallel calls in JS).
    
3. **Agents as Tools**: Agents can be embedded as callable tools within other agents (via `agent.asTool()` mechanism).
    
4. **Handoff Pattern**: Agents pass control to specialized sub-agents for specific queries (using the `handoffs` property in the SDK).
    

## Key Examples Analysis

### 1. Research Bot Example

**Architecture**: Three-stage pipeline with specialized agents:

- **Planner Agent**: Generates 5-15 targeted search queries.
    
- **Search Agent**: Executes web searches in parallel using a search tool.
    
- **Writer Agent**: Synthesizes findings into comprehensive reports.
    

**Key Patterns**:

- Parallel search execution with `Promise.all()` for simultaneous web queries.
    
- Structured data models (using schemas) for agent communication.
    
- Real-time progress tracking with console UI (e.g., spinner or progress bar) to show ongoing searches.
    
- Graceful error handling to capture partial results even if some searches fail.
    

### 2. Financial Research Agent

**Architecture**: Five specialized agents working in sequence:

- **Planner**: Creates a financial information search strategy.
    
- **Search**: Gathers financial data from the web.
    
- **Financials**: Analyzes fundamentals (revenue, margins).
    
- **Risk**: Identifies potential threats.
    
- **Verifier**: Performs quality assurance and fact-checking.
    

**Key Patterns**:

- Agent-as-tool pattern for dynamic agent composition (one agent calls another as a function/tool).
    
- Multi-level verification for data quality (multiple passes to ensure accuracy).
    
- Custom output extractors for integrating tool outputs into the agent loop.
    
- Model selection based on task complexity (e.g., use GPT-4 for analysis vs. a lighter model for simple tasks).
    

### 3. Competitive Intelligence Example

**Architecture**: Four-agent system for competitive analysis:

- **Research Agent**: Gathers competitor information.
    
- **Analysis Agent**: Performs competitive positioning analysis.
    
- **SWOT Agent**: Generates a structured SWOT analysis.
    
- **Report Agent**: Produces an executive summary report.
    

**Key Patterns**:

- Progressive data accumulation through pipeline stages (each agent adds to the data).
    
- Structured SWOT analysis models for consistent output (using defined schemas for Strengths, Weaknesses, etc.).
    
- Comparative analysis across multiple companies (parallel processing of competitor data).
    
- Rich reporting with actionable insights (final output combines insights from all previous agents).
    

### 4. Parallelization Patterns

**Key Techniques**:

- Use of `Promise.all()` (or `Promise.allSettled()`) for parallel agent or API call execution to improve speed.
    
- Using event-driven callbacks or `Promise.race` patterns to handle tasks as they complete (for progress updates similar to `asyncio.as_completed` in Python).
    
- Semaphore-based rate limiting to cap concurrent external requests (prevent overwhelming APIs).
    
- Batch processing for large datasets to balance throughput and resource usage.
    

## Implementation Strategy

### Phase 1: Company Discovery System

#### 1.1 Discovery Agent

```typescript
const companyDiscoveryAgent = new Agent({
    name: "ZebraDiscoveryAgent",
    instructions: `
    Find companies matching zebra criteria:
    - Size: 50-500 employees
    - Growth stage with recent funding or revenue growth
    - Specific industry/vertical alignment
    - Technology adoption indicators
    - Pain points that match our solution
    `,
    model: "gpt-4",
    tools: [ webSearchTool ],  // uses a web search tool for data gathering
    outputType: CompanyDiscoveryResultSchema  // schema with a list of discovered companies
});
```

_The `CompanyDiscoveryResultSchema` could be a Zod schema, e.g. an object containing `companies: CompanyProfile[]`._

#### 1.2 Qualification Agent

```typescript
const qualificationAgent = new Agent({
    name: "ZebraQualificationAgent",
    instructions: `
    Deep dive into each company to assess:
    - Business model and revenue streams
    - Current technology stack
    - Growth trajectory and funding
    - Decision-maker accessibility
    - Urgency indicators
    `,
    model: "gpt-4",
    tools: [ webSearchTool ],
    outputType: CompanyProfileSchema  // returns an enriched CompanyProfile with a zebra_score
});
```

_This agent researches each company in detail and may assign a `zebra_score` to indicate fit._

#### 1.3 Scoring Agent

```typescript
const scoringAgent = new Agent({
    name: "ZebraScoringAgent",
    instructions: `
    Score companies on:
    - Problem/Solution Fit (0-10)
    - Market Accessibility (0-10)
    - Company Size & Growth (0-10)
    - Urgency & Timing (0-10)
    - Competitive Position (0-10)
    `,
    model: "gpt-4",
    outputType: CompanyScoreSchema  // structured output with scores for each category
});
```

_The `CompanyScoreSchema` would define a numeric score (0-10) for each of the listed criteria._

### Phase 2: Contact Discovery System

#### 2.1 Contact Finder Agent

```typescript
const contactFinderAgent = new Agent({
    name: "ContactFinderAgent",
    instructions: `
    Find 2-4 key decision makers:
    - Marketing leadership (CMO, VP Marketing, Marketing Director)
    - Growth/Revenue leaders
    Include LinkedIn profiles and contact info when available.
    `,
    model: "gpt-4",
    tools: [ webSearchTool ],
    outputType: z.array(ContactSchema)  // returns a list of basic contact info
});
```

#### 2.2 Contact Enrichment Agent

```typescript
const contactEnrichmentAgent = new Agent({
    name: "ContactEnrichmentAgent",
    instructions: `
    Enrich contact profiles with:
    - Professional background
    - Recent activities/posts
    - Contact information
    - Best approach strategies
    `,
    model: "gpt-4",
    tools: [ webSearchTool ],
    outputType: EnrichedContactSchema  // returns detailed contact profile
});
```

### Orchestration Manager

Coordinating all agents in a multi-phase workflow:

```typescript
class ZebraHuntingManager {
    constructor() {
        this.discoveryAgent = companyDiscoveryAgent;
        this.qualificationAgent = qualificationAgent;
        this.scoringAgent = scoringAgent;
        this.contactFinder = contactFinderAgent;
        this.maxConcurrent = 10;
    }

    async huntZebras(criteria: HuntingCriteria): Promise<ZebraResults> {
        // Phase 1: Discovery
        const companies = await this._discoverCompanies(criteria);
        
        // Phase 2: Parallel Qualification
        const qualified = await this._qualifyCompaniesParallel(companies);
        
        // Phase 3: Scoring and Ranking
        const scored = await this._scoreCompanies(qualified);
        
        // Phase 4: Parallel Contact Discovery for top companies
        const topCompanies = scored.slice(0, 20);  // focus on top 20 companies
        const contacts = await this._findContactsParallel(topCompanies);
        
        return {
            companies: scored,
            contacts: contacts,
            recommendations: this._generateRecommendations(scored, contacts)
        };
    }

    // ... (internal helper methods like _discoverCompanies, _qualifyCompaniesParallel, _scoreCompanies, etc.) ...
}
```

_This manager class orchestrates the overall zebra-hunting process, using the agents defined earlier. The `_discoverCompanies` method would use the discovery agent to gather companies matching criteria, `_qualifyCompaniesParallel` would run multiple qualification agents in parallel (e.g., with `Promise.all` and a concurrency limit), `_scoreCompanies` would apply scoring, and `_findContactsParallel` would find contacts for each top company in parallel._

## Code Patterns and Best Practices

### 1. Parallel Processing Pattern

Process a list of items in parallel using batch execution to avoid overloading resources:

```typescript
async function processCompaniesParallel(companies: string[], batchSize = 10): Promise<any[]> {
    const results: any[] = [];
    for (let i = 0; i < companies.length; i += batchSize) {
        const batch = companies.slice(i, i + batchSize);
        // Launch analysis tasks for this batch
        const tasks = batch.map(company => analyzeCompany(company));
        // Wait for all tasks in the batch to settle
        const batchResults = await Promise.allSettled(tasks);
        for (const res of batchResults) {
            if (res.status === 'fulfilled') {
                results.push(res.value);
            } else {
                console.error(`Error: ${res.reason}`);
            }
        }
        // Rate limit between batches
        if (i + batchSize < companies.length) {
            await new Promise(resolve => setTimeout(resolve, 1000));  // pause 1 second between batches
        }
    }
    return results;
}
```

**Pattern Explanation**: This function processes an array of `companies` in batches of 10. Each batch of companies is processed in parallel (using `Promise.allSettled` to capture errors without failing the whole batch). After each batch, it waits 1 second to avoid hitting rate limits. Errors are logged but do not stop the processing of other items.

### 2. Error Handling with Retry

Implement robust error handling with exponential backoff for transient failures:

```typescript
async function runWithRetry(agent: Agent, inputData: string, maxRetries = 3): Promise<RunResult> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await run(agent, inputData);
        } catch (error) {
            if (attempt === maxRetries - 1) {
                throw error;  // rethrow on last attempt
            }
            const delay = 2 ** attempt * 1000;  // exponential backoff: 1s, 2s, 4s...
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
    // If it exits the loop, throw an error (should not normally happen)
    throw new Error("runWithRetry: unexpected exit without returning or throwing");
}
```

**Pattern Explanation**: This function attempts to run an agent up to 3 times. If an exception is caught, it waits an exponentially increasing delay (1s, 2s, 4s, ...) before retrying. On the final attempt, any error is propagated upward.

### 3. Rate Limiting with Semaphore

Control concurrency using a semaphore to limit simultaneous operations:

```typescript
class RateLimitedManager {
    private semaphore: Semaphore;
    constructor(maxConcurrent = 10) {
        this.semaphore = new Semaphore(maxConcurrent);
    }
    async runWithLimit(agent: Agent, inputData: string): Promise<RunResult> {
        await this.semaphore.acquire();
        try {
            return await run(agent, inputData);
        } finally {
            this.semaphore.release();
        }
    }
}

// Minimal semaphore implementation
class Semaphore {
    private available: number;
    private queue: Array<() => void>;
    constructor(max: number) {
        this.available = max;
        this.queue = [];
    }
    async acquire(): Promise<void> {
        if (this.available > 0) {
            this.available -= 1;
        } else {
            await new Promise<void>(resolve => this.queue.push(resolve));
        }
    }
    release(): void {
        if (this.queue.length > 0) {
            // If there are waiting processes, notify the next in line
            const resolve = this.queue.shift();
            if (resolve) resolve();
        } else {
            this.available += 1;
        }
    }
}
```

**Pattern Explanation**: The `RateLimitedManager` wraps an agent call, ensuring that no more than `maxConcurrent` operations run at the same time. The `Semaphore` class manages permits; if none are available, further calls wait until a permit is released. This prevents overloading external resources or APIs by too many parallel calls.

### 4. Data Model Best Practices

Leverage TypeScript and Zod for clear data models and validation:

```typescript
import { z } from 'zod';

const ZebraCompanySchema = z.object({
    name: z.string().describe("Company name"),
    website: z.string().describe("Company website"),
    industry: z.string().describe("Primary industry"),
    employee_count: z.number().optional(),  // optional field
    revenue_range: z.string().optional(),
    funding_stage: z.string().optional(),
    technologies: z.array(z.string()).default([]),
    zebra_score: z.number().min(0).max(10).default(0.0),  // score 0.0 to 10.0
    scoring_date: z.string().default(() => new Date().toISOString()),
    discovery_source: z.string().describe("How company was found"),
    last_updated: z.string().default(() => new Date().toISOString())
});
type ZebraCompany = z.infer<typeof ZebraCompanySchema>;
```

**Best Practice**: Define explicit schemas for your data (using `zod` or JSON Schema). This provides:

- Documentation of each field (with `.describe` for clarity).
    
- Validation rules (e.g., `min(0).max(10)` for score range).
    
- Default values and optional fields handling.  
    Using structured schemas ensures that agents produce well-formed outputs and facilitates easier debugging and integration.
    

### 5. Progress Tracking Pattern

For long-running processes, give feedback to the user via console output or a progress indicator:

```typescript
import ora from 'ora';

async function researchWithProgress(companies: string[]): Promise<any[]> {
    const spinner = ora("Researching companies...").start();
    const results: any[] = [];
    for (const company of companies) {
        const result = await researchCompany(company);
        results.push(result);
        spinner.text = `Researched ${company}`;  // update progress text
    }
    spinner.succeed("Research complete.");
    return results;
}
```

**Pattern Explanation**: This uses the `ora` library to display a spinner in the console. As each company is processed, the spinner text is updated. Finally, `spinner.succeed()` marks the task as done. Keeping users informed about progress (especially in Phase 1 where 50-100 companies are processed) improves transparency and user experience.

### 6. Streaming Results Pattern

Stream agent outputs as they become available, using an async generator:

```typescript
async function* streamResearchResults(query: string): AsyncGenerator<string, void, unknown> {
    const resultStream = await run(researchAgent, query, { stream: true });
    // Process streaming events as they come in
    for await (const event of resultStream) {
        // Extract text from events using helper function
        if (event.type === 'text') {
            yield event.text;
        }
    }
    // Final output is available after streaming completes
    yield resultStream.finalOutput;
}
```

**Pattern Explanation**: This function executes a `researchAgent` with streaming enabled. Using a `for await...of` loop on `resultStream.toTextStream()`, it yields incremental text output (for example, partial findings or draft content). Once the stream indicates completion, it yields the final output (which may be a synthesized report). This pattern is useful for real-time feedback in user interfaces or logging, allowing consumers of the function to receive data as soon as the agent produces it.

### 7. Agent Composition Pattern

Treat one agent as a tool for another agent to enable modular workflows:

```typescript
// Turn the discovery agent into a callable tool for another agent
const discoveryTool = companyDiscoveryAgent.asTool({
    toolName: "discover_companies",
    toolDescription: "Find companies matching criteria",
    customOutputExtractor: async (res) => {
        // Extract the list of companies from the result
        return String(res.finalOutput.companies);
    }
});

// Assume contactTool and enrichmentTool are similarly created from other agents...
const orchestratorAgent = new Agent({
    name: "ResearchOrchestrator",
    instructions: "Coordinate company and contact research",
    tools: [ discoveryTool, contactTool, enrichmentTool ],
    model: "gpt-4"
});
```

**Pattern Explanation**: Using `Agent.asTool()`, an agent can be wrapped as a tool that another agent can call. In this example, `companyDiscoveryAgent` is exposed as a tool named `"discover_companies"` with a custom output extractor to pass only the list of companies to the calling agent. The `orchestratorAgent` can now decide when to invoke `discover_companies`, `contactTool`, or `enrichmentTool` as part of its reasoning. This composition pattern allows complex flows where a high-level agent delegates subtasks to specialized sub-agents without manual intervention.

### Best Practices Summary

1. **Use structured outputs for agent communication** – define schemas (Zod or JSON Schema) to validate and parse agent outputs.
    
2. **Implement rate limiting** for external API/tool calls to avoid timeouts or bans (use semaphores or throttling).
    
3. **Process data in batches** (e.g., 10-20 items) for efficiency and to control memory usage in large runs.
    
4. **Use `async/await` for all I/O operations** – it keeps code readable and leverages concurrency where possible.
    
5. **Add comprehensive error handling** – implement retries for transient failures and handle exceptions without crashing long workflows.
    
6. **Include progress tracking** – for long tasks, use console output, spinners, or logs to show progress (especially important in multi-phase agents).
    
7. **Leverage tracing** – use the SDK’s tracing to debug and monitor agent behavior across complex workflows.
    
8. **Separate concerns with specialized agents** – each agent should have a clear responsibility; compose them for complex tasks rather than one monolithic agent.
    
9. **Cache results** (if applicable) – avoid repeating expensive operations (e.g., web searches or API calls) by caching outputs when running similar queries.
    
10. **Test on small scales first** – before scaling up to 100 companies or parallel agents, test the process with a small subset to ensure correctness and tweak parameters.
    

## Web Search Integration Patterns

### 1. WebSearchTool Usage

The SDK provides a built-in `webSearchTool` that's hosted by OpenAI. This is a **hosted tool** that uses OpenAI's infrastructure:

```typescript
import { Agent, webSearchTool } from '@openai/agents';

// Using the built-in WebSearchTool with configuration
const searchAgent = new Agent({
    name: "SearchAgent",
    instructions: "Search the web for information",
    tools: [ 
        webSearchTool({
            // Optional configuration
            userLocation: { type: 'approximate', city: 'New York' },
            searchContextSize: 10  // Number of results to consider
        })
    ],
    model: "gpt-4o",
    modelSettings: { toolChoice: 'required' }  // Force tool usage
});

// For custom search tools, you can create your own:
import { tool } from '@openai/agents';
import { z } from 'zod';

const customSearchTool = tool({
    name: "custom_search",
    description: "Search specific databases or APIs",
    parameters: z.object({ query: z.string() }),
    async execute({ query }) {
        // Your custom search implementation
        return await yourSearchAPI(query);
    }
});
```

**Important Notes**: 
- The `webSearchTool()` is a hosted tool provided by OpenAI
- It requires appropriate API access and may have usage limits
- For production use with 50-100 companies, consider implementing custom search tools with your preferred search APIs (Serper, Tavily, Bing, etc.) for better control over rate limits and costs

### 2. Search Query Optimization

It's often useful to have an agent generate optimized search queries. For instance, a **SmartSearchAgent** that plans diverse queries:

```typescript
const smartSearchAgent = new Agent({
    name: "SmartSearchAgent",
    instructions: `
    Generate targeted search queries for finding zebra companies:

    1. Industry-specific searches:
       - "SaaS companies 50-500 employees [industry]"
       - "[industry] companies Series A B funding 2024"

    2. Technology stack searches:
       - "companies using [technology] [location]"
       - "[technology] case studies enterprise"

    3. Problem/pain point searches:
       - "[problem] solution enterprise companies"
       - "companies struggling with [challenge]"

    4. Growth indicator searches:
       - "fastest growing [industry] companies 2024"
       - "[industry] companies recent funding rounds"

    Generate 5-10 diverse queries per search intent.
    `,
    model: "gpt-4",
    outputType: SearchQueryPlanSchema  // e.g., schema for a list of queries grouped by intent
});
```

This agent (using GPT-4) will create multiple nuanced search queries covering different angles (industry, technology, pain points, growth signals). Those queries can then be executed by a search agent or tool to gather data.

### 3. Search Result Processing

After obtaining raw search results (e.g., URLs or text snippets), an agent can extract structured information. For example:

```typescript
async function processSearchResults(searchResults: string[]): Promise<ProcessedResults> {
    const extractionAgent = new Agent({
        name: "DataExtractionAgent",
        instructions: `
        Extract structured company information from search results:
        - Company name
        - Website URL
        - Employee count (if mentioned)
        - Industry/vertical
        - Recent news/funding
        - Key technologies used
        - Contact information (if available)
        `,
        model: "gpt-4",
        outputType: ExtractedCompanyDataSchema  // defines fields like name, website, etc.
    });
    
    const extractedData: ExtractedCompanyData[] = [];
    for (const resultText of searchResults) {
        const runResult = await run(extractionAgent, resultText);
        if (runResult.finalOutput) {
            extractedData.push(runResult.finalOutput);
        }
    }
    return { companies: extractedData };
}
```

**Explanation**: Here `searchResults` might be an array of text snippets (e.g., pages or summaries from web search). The `DataExtractionAgent` is tasked with parsing those into structured `ExtractedCompanyData`. Each result is run through the agent (sequentially in this example), and the final structured output is collected. The returned `ProcessedResults` contains a list of companies with details gleaned from the search.

### 4. Multi-Source Search Strategy

For comprehensive coverage, use diverse sources in parallel. For example:

```typescript
class MultiSourceSearchStrategy {
    async executeSearchStrategy(criteria: SearchCriteria): Promise<Company[]> {
        const tasks: Promise<Company[]>[] = [];
        
        // Different search approaches added to tasks
        tasks.push(this.searchIndustryDatabases(criteria));
        tasks.push(this.searchNewsSources(criteria));
        tasks.push(this.searchSocialPlatforms(criteria));
        tasks.push(this.searchTechStack(criteria));
        
        // Execute all search strategies in parallel
        const results = await Promise.all(tasks);
        
        // Deduplicate and merge results from all sources
        return this.mergeAndDeduplicate(results);
    }
    
    private async searchIndustryDatabases(criteria: SearchCriteria): Promise<Company[]> {
        // Implementation for searching industry-specific databases...
    }
    private async searchNewsSources(criteria: SearchCriteria): Promise<Company[]> {
        // Implementation for searching news and press releases...
    }
    private async searchSocialPlatforms(criteria: SearchCriteria): Promise<Company[]> {
        // Implementation for searching social media or professional networks...
    }
    private async searchTechStack(criteria: SearchCriteria): Promise<Company[]> {
        // Implementation for identifying companies via technology usage...
    }
    private mergeAndDeduplicate(results: Company[][]): Company[] {
        // Merge arrays and remove duplicates...
    }
}
```

**Explanation**: This class defines multiple search methods targeting various data sources (industry databases, news articles, social media, tech stack signals). The `executeSearchStrategy` method runs all these search promises in parallel with `Promise.all`. Once all complete, it merges the lists of companies and removes duplicates. This ensures a broad net is cast to find potential “zebras.”

## Parallel Contact Discovery Implementation

### 1. Contact Discovery Architecture

Finding decision-maker contacts for many companies in parallel can significantly speed up Phase 2:

```typescript
class ContactDiscoverySystem {
    contactFinder: Agent;
    enrichmentAgent: Agent;
    maxConcurrent: number;
    
    constructor() {
        this.contactFinder = contactFinderAgent;
        this.enrichmentAgent = contactEnrichmentAgent;
        this.maxConcurrent = 20;  // allow up to 20 parallel contact searches
    }
    
    async discoverContactsBatch(companies: CompanyProfile[]): Promise<Record<string, Contact[]>> {
        // Create a semaphore to limit concurrency
        const semaphore = new Semaphore(this.maxConcurrent);
        // Launch parallel tasks for each company
        const tasks = companies.map(company => this.findCompanyContacts(company, semaphore));
        
        // Log results as they complete (optional)
        tasks.forEach((task, idx) => {
            task.then(contacts => {
                console.log(`✓ Found ${contacts.length} contacts for ${companies[idx].name}`);
            }).catch(error => {
                console.error(`✗ Failed to find contacts for ${companies[idx].name}: ${error}`);
            });
        });
        
        // Wait for all tasks to finish
        const results: Record<string, Contact[]> = {};
        const settledResults = await Promise.allSettled(tasks);
        settledResults.forEach((res, i) => {
            const companyName = companies[i].name;
            if (res.status === 'fulfilled') {
                results[companyName] = res.value;
            } else {
                results[companyName] = [];
            }
        });
        return results;
    }
    
    private async findCompanyContacts(company: CompanyProfile, semaphore: Semaphore): Promise<Contact[]> {
        await semaphore.acquire();
        try {
            // Step 1: Find potential contacts via the ContactFinder agent
            const searchQuery = `
            Find key decision makers at ${company.name}:
            - Marketing leadership (CMO, VP Marketing, Marketing Director)
            - Growth/Revenue leadership
            - Digital transformation leaders
            Include LinkedIn profiles and contact information.
            `;
            const result = await run(this.contactFinder, searchQuery);
            const basicContacts: Contact[] = result.finalOutput ? result.finalOutput : [];
            
            // Step 2: Enrich each contact's information
            const enrichedContacts: Contact[] = [];
            for (const contact of basicContacts) {
                const enriched = await this.enrichContact(contact, company);
                if (enriched) {
                    enrichedContacts.push(enriched);
                }
            }
            return enrichedContacts;
        } finally {
            semaphore.release();
        }
    }
    
    private async enrichContact(contact: Contact, company: CompanyProfile): Promise<EnrichedContact | null> {
        try {
            const enrichmentQuery = `
            Enrich contact profile for ${contact.name} at ${company.name}:
            - Current role and responsibilities
            - Professional background and experience
            - Recent activities, posts, or speaking engagements
            - Best channels for outreach
            - Potential pain points based on role
            `;
            const result = await run(this.enrichmentAgent, enrichmentQuery);
            return result.finalOutput as EnrichedContact;
        } catch (error) {
            console.error(`Failed to enrich ${contact.name}: ${error}`);
            return null;
        }
    }
}
```

**How it works**: `discoverContactsBatch` takes a list of companies and finds contacts for each in parallel, limited by a semaphore (`maxConcurrent=20` in this case). The `findCompanyContacts` method handles a single company: it uses the `contactFinderAgent` to get basic contacts, then calls `enrichContact` on each to get detailed info. Logging is included to track successes (`✓`) and failures (`✗`) in real time.

### 2. Contact Enrichment Pipeline

The enrichment of contacts can itself be parallelized if needed. In the above system, contacts for a single company are enriched sequentially. If we wanted to speed this up, we could process each contact in parallel too:

```typescript
async function enrichContactsParallel(contacts: Contact[], company: CompanyProfile): Promise<EnrichedContact[]> {
    // Create enrichment tasks for each contact
    const tasks = contacts.map(contact => {
        const query = `
        Enrich profile for ${contact.name} at ${company.name}:
        - Role, background, recent activity, outreach tips...
        `;
        return run(contactEnrichmentAgent, query);
    });
    // Run all enrichment tasks in parallel
    const results = await Promise.allSettled(tasks);
    // Collect successful enrichments
    return results
        .filter(res => res.status === 'fulfilled')
        .map(res => (res as PromiseFulfilledResult<RunResult>).value.finalOutput as EnrichedContact)
        .filter(Boolean);
}
```

In practice, the sequential approach may be sufficient if the number of contacts per company is small (2-4). The parallel approach is shown for completeness – it would attempt to enrich, say, 4 contacts simultaneously for a given company.

### 3. Parallel Processing Optimization

For very large workloads, consider a worker pool approach to balance throughput and resource use:

```typescript
class OptimizedParallelProcessor {
    workerPoolSize: number = 20;
    batchSize: number = 10;
    rateLimitDelay: number = 500;  // 0.5 second delay
    
    async processCompaniesOptimized(companies: string[], operation: (c: string) => Promise<any>): Promise<any[]> {
        const results: any[] = [];
        const queue = [...companies];  // shallow copy of companies to act as a queue
        
        // Create a fixed number of worker tasks
        const workers = Array.from({ length: this.workerPoolSize }, () => (async () => {
            while (queue.length > 0) {
                const company = queue.shift();
                if (!company) break;
                try {
                    const result = await operation(company);
                    results.push(result);
                } catch (error) {
                    console.error(`Worker error: ${error}`);
                }
                // Rate limit between operations
                await new Promise(res => setTimeout(res, this.rateLimitDelay));
            }
        })());
        
        // Wait for all workers to finish
        await Promise.all(workers);
        return results;
    }
}
```

**How it works**: This processor maintains a queue of companies and a pool of 20 workers. Each worker continuously takes the next company from the queue and processes it using the provided `operation` (which could be an agent call). A short delay is added after each operation to avoid hitting rate limits. This approach can handle hundreds of items by distributing work across workers, rather than launching all tasks at once.

## Complete Implementation Example

Below is a comprehensive example that ties everything together – building a full zebra-hunting system using the OpenAI Agents SDK in TypeScript:

```typescript
import { Agent, run, withTrace, withCustomSpan, extractAllTextOutput } from '@openai/agents';
import { tool } from '@openai/agents';
import { z } from 'zod';
import chalk from 'chalk';
import { writeFileSync } from 'fs';

// Data Models (Zod schemas and TypeScript types)
const ZebraCriteriaSchema = z.object({
    industries: z.array(z.string()),
    company_size_min: z.number().default(50),
    company_size_max: z.number().default(500),
    technologies: z.array(z.string()).default([]),
    growth_indicators: z.array(z.string()).default([]),
    geographic_regions: z.array(z.string()).default([])
});
type ZebraCriteria = z.infer<typeof ZebraCriteriaSchema>;

const CompanyProfileSchema = z.object({
    name: z.string(),
    website: z.string(),
    industry: z.string(),
    employee_count_estimate: z.string().optional().nullable(),
    funding_stage: z.string().optional().nullable(),
    technologies_used: z.array(z.string()).default([]),
    recent_news: z.array(z.string()).default([]),
    zebra_score: z.number().default(0.0)
});
type CompanyProfile = z.infer<typeof CompanyProfileSchema>;

const ContactSchema = z.object({
    name: z.string(),
    title: z.string(),
    company: z.string(),
    linkedin_url: z.string().url().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    outreach_priority: z.number().int().min(1).max(5).default(3)
});
type Contact = z.infer<typeof ContactSchema>;

// (Optional) Define enriched contact schema if needed
const EnrichedContactSchema = ContactSchema.extend({
    // Add fields for enriched details
    background: z.string().optional(),
    recent_activity: z.string().optional(),
    // ... other enrichment fields ...
});
type EnrichedContact = z.infer<typeof EnrichedContactSchema>;

// Define a web search tool (for demonstration purposes; needs actual API integration)
const webSearchTool = tool({
    name: "web_search",
    description: "Search the web for relevant information",
    parameters: z.object({ query: z.string() }),
    async execute({ query }) {
        // Placeholder: integrate with an actual search API or database
        console.log(`(Searching the web for: "${query}")`);
        return `Results for "${query}" ...`;  // This should return relevant text or data
    }
});

// Zebra Hunting System encapsulating Phase 1 and Phase 2
class ZebraHuntingSystem {
    private discoveryAgent: Agent;
    private qualificationAgent: Agent;
    private contactFinder: Agent;
    
    constructor() {
        // Initialize agents in constructor
        this.discoveryAgent = new Agent({
            name: "CompanyDiscovery",
            instructions: "Find companies matching the given criteria. Focus on growth-stage companies with strong indicators.",
            model: "gpt-4o",
            tools: [ webSearchTool ],
            outputType: z.array(CompanyProfileSchema)  // expects a list of CompanyProfile objects
        });
        this.qualificationAgent = new Agent({
            name: "CompanyQualification",
            instructions: "Analyze companies for zebra fit. Research business model, growth, and technology adoption, and assign a zebra_score.",
            model: "gpt-4o",
            tools: [ webSearchTool ],
            outputType: CompanyProfileSchema  // returns a CompanyProfile with updated fields (e.g., zebra_score)
        });
        this.contactFinder = new Agent({
            name: "ContactFinder",
            instructions: "Find 2-4 key decision makers in marketing/growth roles. Include LinkedIn and contact info when available.",
            model: "gpt-4o",
            tools: [ webSearchTool ],
            outputType: z.array(ContactSchema)  // returns a list of Contact
        });
    }
    
    async huntZebras(criteria: ZebraCriteria, targetCount: number = 50): Promise<{
        summary: any,
        top_zebras: CompanyProfile[],
        contacts: Record<string, Contact[]>,
        recommendations: string[]
    }> {
        return await withTrace("Zebra Hunting Session", async () => {
            // Phase 1: Company Discovery
            console.log(chalk.bold.blue("Phase 1: Discovering potential zebras..."));
            const companies = await this.discoverPhase(criteria, targetCount);
            
            // Phase 2: Qualification
            console.log(chalk.bold.blue(`Phase 2: Qualifying ${companies.length} companies...`));
            const qualified = await this.qualificationPhase(companies);
            
            // Phase 3: Contact Discovery for top companies
            console.log(chalk.bold.blue("Phase 3: Finding contacts for top companies..."));
            const contacts = await this.contactDiscoveryPhase(qualified.slice(0, 20));
            
            // Phase 4: Generate final report
            const report = this.generateReport(qualified, contacts);
            return report;
        });
    }
    
    private async discoverPhase(criteria: ZebraCriteria, targetCount: number): Promise<CompanyProfile[]> {
        return await withCustomSpan("Discovery Phase", async () => {
            // Generate search queries from criteria (this could be a simple function or an agent)
            const searchQueries = this.generateSearchQueries(criteria);
            const companies: CompanyProfile[] = [];
            
            // Execute search queries sequentially (could also do in parallel batches)
            for (const query of searchQueries) {
                const result = await run(this.discoveryAgent, `Find companies: ${query}`);
                if (result.finalOutput) {
                    companies.push(...result.finalOutput);
                }
                if (companies.length >= targetCount) break;
            }
            // Deduplicate companies by name or domain to ensure uniqueness
            const uniqueCompanies = this.deduplicateCompanies(companies);
            return uniqueCompanies.slice(0, targetCount);
        });
    }
    
    private async qualificationPhase(companies: CompanyProfile[]): Promise<CompanyProfile[]> {
        return await withCustomSpan("Qualification Phase", async () => {
            const qualified: CompanyProfile[] = [];
            const batchSize = 10;
            for (let i = 0; i < companies.length; i += batchSize) {
                const batch = companies.slice(i, i + batchSize);
                const batchResults = await this.qualifyBatch(batch);
                qualified.push(...batchResults);
            }
            // Sort companies by zebra_score in descending order
            qualified.sort((a, b) => (b.zebra_score || 0) - (a.zebra_score || 0));
            return qualified;
        });
    }
    
    private async contactDiscoveryPhase(companies: CompanyProfile[]): Promise<Record<string, Contact[]>> {
        return await withCustomSpan("Contact Discovery Phase", async () => {
            const contacts: Record<string, Contact[]> = {};
            // Find contacts for each company in parallel
            const tasks = companies.map(company => this.findContacts(company));
            const results = await Promise.allSettled(tasks);
            results.forEach((res, index) => {
                const companyName = companies[index].name;
                if (res.status === 'fulfilled') {
                    contacts[companyName] = res.value;
                } else {
                    console.error(`Failed for ${companyName}: ${res.reason}`);
                    contacts[companyName] = [];
                }
            });
            return contacts;
        });
    }
    
    private async findContacts(company: CompanyProfile): Promise<Contact[]> {
        const query = `Find marketing/growth decision makers at ${company.name} (${company.website})`;
        const result = await run(this.contactFinder, query);
        return result.finalOutput ? result.finalOutput : [];
    }
    
    private generateReport(companies: CompanyProfile[], contacts: Record<string, Contact[]>): any {
        const totalContactsFound = Object.values(contacts).reduce((sum, list) => sum + list.length, 0);
        return {
            summary: {
                total_companies_found: companies.length,
                companies_with_contacts: Object.values(contacts).filter(list => list.length > 0).length,
                total_contacts_found: totalContactsFound,
                timestamp: new Date().toISOString()
            },
            top_zebras: companies.slice(0, 20),
            contacts: contacts,
            recommendations: this.generateRecommendations(companies, contacts)
        };
    }
    
    private generateRecommendations(companies: CompanyProfile[], contacts: Record<string, Contact[]>): string[] {
        const recommendations: string[] = [];
        for (const company of companies.slice(0, 10)) {
            const contactList = contacts[company.name] || [];
            if (contactList.length > 0) {
                recommendations.push(
                    `Priority outreach: ${company.name} - ` +
                    `${contactList.length} contacts found, ` +
                    `score: ${company.zebra_score.toFixed(1)}/10`
                );
            }
        }
        return recommendations;
    }
    
    // Helper: create search queries based on criteria
    private generateSearchQueries(criteria: ZebraCriteria): string[] {
        const queries: string[] = [];
        // Example queries using criteria (industries, technologies, etc.)
        for (const industry of criteria.industries) {
            queries.push(`${industry} companies ${criteria.company_size_min}-${criteria.company_size_max} employees recent funding`);
        }
        if (criteria.technologies.length) {
            queries.push(...criteria.technologies.map(tech => `companies using ${tech} ${criteria.company_size_min}-${criteria.company_size_max} employees`));
        }
        if (criteria.growth_indicators.length) {
            queries.push(...criteria.growth_indicators.map(ind => `companies ${ind} ${new Date().getFullYear()}`));
        }
        // Add more query generation logic as needed...
        return queries;
    }
    
    // Helper: remove duplicate companies (e.g., by name or domain)
    private deduplicateCompanies(companies: CompanyProfile[]): CompanyProfile[] {
        const seen = new Set<string>();
        return companies.filter(company => {
            const key = company.name.toLowerCase();
            if (seen.has(key)) {
                return false;
            } else {
                seen.add(key);
                return true;
            }
        });
    }
    
    // Helper: concurrently qualify a batch of companies
    private async qualifyBatch(companies: CompanyProfile[]): Promise<CompanyProfile[]> {
        const tasks = companies.map(company => {
            const prompt = `Qualify company: ${company.name}`;  // could incorporate more company info into prompt
            return run(this.qualificationAgent, prompt);
        });
        const results = await Promise.all(tasks);
        // Extract final outputs (CompanyProfile objects)
        return results.map(res => res.finalOutput as CompanyProfile).filter(Boolean);
    }
}

// Usage example
(async () => {
    const hunter = new ZebraHuntingSystem();
    const criteria: ZebraCriteria = {
        industries: ["SaaS", "Technology", "Healthcare"],
        company_size_min: 50,
        company_size_max: 500,
        technologies: ["AI", "Machine Learning"],
        growth_indicators: ["Series A", "Series B", "20% YoY growth"],
        geographic_regions: []
    };
    
    const results = await hunter.huntZebras(criteria, 50);
    // Save results to a JSON file
    writeFileSync("zebra_results.json", JSON.stringify(results, null, 2));
    
    console.log(`Found ${results.summary.total_companies_found} potential zebras!`);
    console.log(`Identified ${results.summary.total_contacts_found} contacts.`);
})();
```