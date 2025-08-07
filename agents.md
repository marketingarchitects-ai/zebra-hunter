# OpenAI Agents SDK Documentation for Zebra Hunting Project

## Project Overview
Building a two-phase research agent system:
1. **Phase 1**: Find 50-100 potential "zebra" clients through deep web research
2. **Phase 2**: Identify 2-4 key contacts per company (Marketing Directors, VPs) with contact info - run in parallel

## Table of Contents
1. [SDK Architecture Overview](#sdk-architecture-overview)
2. [Key Examples Analysis](#key-examples-analysis)
3. [Implementation Strategy](#implementation-strategy)
4. [Code Patterns and Best Practices](#code-patterns-and-best-practices)

---

## SDK Architecture Overview

### Core Components

#### 1. Agent Class
The fundamental building block - an AI-powered entity with specific instructions, tools, and output types:
```python
from agents import Agent

agent = Agent(
    name="AgentName",
    instructions="Detailed instructions for the agent",
    model="gpt-4o",  # or "o3-mini" for lighter tasks
    tools=[WebSearchTool(), CustomTool()],  # Optional tools
    output_type=PydanticModel,  # Optional structured output
)
```

#### 2. Runner Class
Executes agents with input and returns results:
```python
from agents import Runner

# Synchronous execution
result = await Runner.run(agent, "input message")

# Streaming execution for real-time updates
result = Runner.run_streamed(agent, "input message")
async for event in result.stream_events():
    # Process streaming events
```

#### 3. Structured Data Models
Using Pydantic for type-safe data passing between agents:
```python
from pydantic import BaseModel

class CompanyProfile(BaseModel):
    name: str
    industry: str
    size_range: str
    website: str
```

#### 4. Tracing and Monitoring
Built-in support for OpenAI platform tracing:
```python
from agents import trace, custom_span

with trace("Operation name"):
    # Your code here
    with custom_span("Sub-operation"):
        # Nested span for detailed tracking
```

### Multi-Agent Orchestration Patterns

1. **Sequential Pipeline**: Agents process data in sequence
2. **Parallel Execution**: Multiple agents work simultaneously
3. **Agents as Tools**: Agents can be embedded as tools in other agents
4. **Handoff Pattern**: Agents pass control to specialized agents

## Key Examples Analysis

### 1. Research Bot Example
**Location**: `examples/research_bot/`

**Architecture**: Three-stage pipeline with specialized agents:
- **Planner Agent**: Generates 5-15 targeted search queries
- **Search Agent**: Executes searches in parallel using WebSearchTool
- **Writer Agent**: Synthesizes findings into comprehensive reports

**Key Patterns**:
- Parallel search execution with `asyncio.gather()`
- Structured data models for agent communication
- Real-time progress tracking with Rich console UI
- Graceful error handling with partial results

### 2. Financial Research Agent
**Location**: `examples/financial_research_agent/`

**Architecture**: Five specialized agents working in sequence:
- **Planner**: Creates financial search strategy
- **Search**: Gathers financial data from web
- **Financials**: Analyzes fundamentals (revenue, margins)
- **Risk**: Identifies potential threats
- **Verifier**: Quality assurance and fact-checking

**Key Patterns**:
- Agent-as-tool pattern for dynamic composition
- Multi-level verification for data quality
- Custom output extractors for tool integration
- Model selection based on task complexity

### 3. Competitive Intelligence Example
**Location**: `examples/competitive_intelligence/`

**Architecture**: Four-agent system for competitive analysis:
- **Research Agent**: Gathers competitor information
- **Analysis Agent**: Performs competitive positioning
- **SWOT Agent**: Strategic analysis
- **Report Agent**: Executive synthesis

**Key Patterns**:
- Progressive data accumulation through stages
- Structured SWOT analysis models
- Comparative analysis across multiple companies
- Rich reporting with actionable insights

### 4. Parallelization Patterns
**Location**: `examples/agent_patterns/parallelization.py`

**Key Techniques**:
- `asyncio.gather()` for parallel agent execution
- `asyncio.as_completed()` for progress tracking
- Semaphore-based rate limiting
- Batch processing for large datasets

## Implementation Strategy

### Phase 1: Company Discovery System

#### 1.1 Discovery Agent
```python
company_discovery_agent = Agent(
    name="ZebraDiscoveryAgent",
    instructions="""
    Find companies matching zebra criteria:
    - Size: 50-500 employees
    - Growth stage with recent funding or revenue growth
    - Specific industry/vertical alignment
    - Technology adoption indicators
    - Pain points that match our solution
    """,
    model="gpt-4o",
    tools=[WebSearchTool()],
    output_type=CompanyDiscoveryResult,
)
```

#### 1.2 Qualification Agent
```python
qualification_agent = Agent(
    name="ZebraQualificationAgent",
    instructions="""
    Deep dive into each company to assess:
    - Business model and revenue streams
    - Current technology stack
    - Growth trajectory and funding
    - Decision-maker accessibility
    - Urgency indicators
    """,
    model="gpt-4o",
    tools=[WebSearchTool()],
    output_type=CompanyQualification,
)
```

#### 1.3 Scoring Agent
```python
scoring_agent = Agent(
    name="ZebraScoringAgent",
    instructions="""
    Score companies on:
    - Problem/Solution Fit (0-10)
    - Market Accessibility (0-10)
    - Company Size & Growth (0-10)
    - Urgency & Timing (0-10)
    - Competitive Position (0-10)
    """,
    model="gpt-4o",
    output_type=CompanyScore,
)
```

### Phase 2: Contact Discovery System

#### 2.1 Contact Finder Agent
```python
contact_finder_agent = Agent(
    name="ContactFinderAgent",
    instructions="""
    Find 2-4 key decision makers:
    - Marketing Directors/VPs
    - CMOs
    - Growth/Revenue leaders
    Include LinkedIn profiles and contact info when available
    """,
    model="gpt-4o",
    tools=[WebSearchTool()],
    output_type=ContactList,
)
```

#### 2.2 Contact Enrichment Agent
```python
contact_enrichment_agent = Agent(
    name="ContactEnrichmentAgent",
    instructions="""
    Enrich contact profiles with:
    - Professional background
    - Recent activities/posts
    - Contact information
    - Best approach strategies
    """,
    model="gpt-4o",
    tools=[WebSearchTool()],
    output_type=EnrichedContact,
)
```

### Orchestration Manager

```python
class ZebraHuntingManager:
    def __init__(self):
        self.discovery_agent = company_discovery_agent
        self.qualification_agent = qualification_agent
        self.scoring_agent = scoring_agent
        self.contact_finder = contact_finder_agent
        self.max_concurrent = 10
        
    async def hunt_zebras(self, criteria: HuntingCriteria) -> ZebraResults:
        # Phase 1: Discovery
        companies = await self._discover_companies(criteria)
        
        # Phase 2: Parallel Qualification
        qualified = await self._qualify_companies_parallel(companies)
        
        # Phase 3: Scoring and Ranking
        scored = await self._score_companies(qualified)
        
        # Phase 4: Parallel Contact Discovery for top companies
        top_companies = scored[:20]  # Focus on top 20
        contacts = await self._find_contacts_parallel(top_companies)
        
        return ZebraResults(
            companies=scored,
            contacts=contacts,
            recommendations=self._generate_recommendations(scored, contacts)
        )
```

## Code Patterns and Best Practices

### 1. Parallel Processing Pattern

```python
async def process_companies_parallel(companies: List[str], batch_size: int = 10):
    """Process companies in parallel batches with rate limiting."""
    results = []
    
    for i in range(0, len(companies), batch_size):
        batch = companies[i:i+batch_size]
        
        # Create tasks for batch
        tasks = [
            asyncio.create_task(analyze_company(company))
            for company in batch
        ]
        
        # Wait for batch completion with progress tracking
        for task in asyncio.as_completed(tasks):
            try:
                result = await task
                results.append(result)
            except Exception as e:
                print(f"Error: {e}")
                
        # Rate limit between batches
        if i + batch_size < len(companies):
            await asyncio.sleep(1.0)
    
    return results
```

### 2. Error Handling with Retry

```python
async def run_with_retry(agent: Agent, input_data: str, max_retries: int = 3):
    """Run agent with exponential backoff retry."""
    for attempt in range(max_retries):
        try:
            return await Runner.run(agent, input_data)
        except Exception as e:
            if attempt == max_retries - 1:
                raise
            delay = 2 ** attempt
            await asyncio.sleep(delay)
```

### 3. Rate Limiting with Semaphore

```python
class RateLimitedManager:
    def __init__(self, max_concurrent: int = 10):
        self.semaphore = asyncio.Semaphore(max_concurrent)
        
    async def run_with_limit(self, agent: Agent, input_data: str):
        async with self.semaphore:
            return await Runner.run(agent, input_data)
```

### 4. Data Model Best Practices

```python
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ZebraCompany(BaseModel):
    # Required fields
    name: str = Field(description="Company name")
    website: str = Field(description="Company website")
    industry: str = Field(description="Primary industry")
    
    # Optional enrichment fields
    employee_count: Optional[int] = None
    revenue_range: Optional[str] = None
    funding_stage: Optional[str] = None
    technologies: List[str] = Field(default_factory=list)
    
    # Scoring fields
    zebra_score: float = Field(default=0.0, ge=0.0, le=10.0)
    scoring_date: datetime = Field(default_factory=datetime.now)
    
    # Metadata
    discovery_source: str = Field(description="How company was found")
    last_updated: datetime = Field(default_factory=datetime.now)
```

### 5. Progress Tracking Pattern

```python
from rich.progress import Progress, SpinnerColumn, TextColumn

async def research_with_progress(companies: List[str]):
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        transient=True,
    ) as progress:
        task = progress.add_task("Researching companies...", total=len(companies))
        
        results = []
        for company in companies:
            result = await research_company(company)
            results.append(result)
            progress.update(task, advance=1, description=f"Researched {company}")
            
        return results
```

### 6. Streaming Results Pattern

```python
async def stream_research_results(query: str):
    """Stream results as they become available."""
    result = Runner.run_streamed(research_agent, query)
    
    async for event in result.stream_events():
        if isinstance(event, PartialResultEvent):
            # Yield intermediate results
            yield event.partial_data
        elif isinstance(event, CompletionEvent):
            # Final result
            yield result.final_output
```

### 7. Agent Composition Pattern

```python
# Create specialized agent as a tool
discovery_tool = discovery_agent.as_tool(
    tool_name="discover_companies",
    tool_description="Find companies matching criteria",
    custom_output_extractor=lambda r: r.final_output.companies
)

# Compose into orchestrator agent
orchestrator = Agent(
    name="ResearchOrchestrator",
    instructions="Coordinate company and contact research",
    tools=[discovery_tool, contact_tool, enrichment_tool],
    model="gpt-4o"
)
```

### Best Practices Summary

1. **Always use structured data models** (Pydantic) for agent communication
2. **Implement rate limiting** for external API calls
3. **Process in batches** (10-20 items) for memory efficiency
4. **Use async/await** for all I/O operations
5. **Add comprehensive error handling** with retries
6. **Include progress tracking** for long-running operations
7. **Use tracing** for debugging and monitoring
8. **Separate concerns** with specialized agents
9. **Cache results** to avoid redundant API calls
10. **Test with smaller datasets** before scaling to 50-100 companies

## Web Search Integration Patterns

### 1. WebSearchTool Usage

The SDK provides a built-in `WebSearchTool` that integrates with web search APIs:

```python
from agents.tools import WebSearchTool

# Basic usage in an agent
search_agent = Agent(
    name="SearchAgent",
    instructions="Search the web for information",
    tools=[WebSearchTool()],
    model="gpt-4o"
)
```

### 2. Search Query Optimization

```python
class SmartSearchAgent(Agent):
    """Agent that generates optimized search queries."""
    
    def __init__(self):
        super().__init__(
            name="SmartSearchAgent",
            instructions="""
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
            """,
            model="gpt-4o",
            output_type=SearchQueryPlan
        )
```

### 3. Search Result Processing

```python
async def process_search_results(search_results: List[str]) -> ProcessedResults:
    """Extract structured data from search results."""
    
    extraction_agent = Agent(
        name="DataExtractionAgent",
        instructions="""
        Extract structured company information from search results:
        - Company name
        - Website URL
        - Employee count (if mentioned)
        - Industry/vertical
        - Recent news/funding
        - Key technologies used
        - Contact information (if available)
        """,
        model="gpt-4o",
        output_type=ExtractedCompanyData
    )
    
    # Process each result
    extracted_data = []
    for result in search_results:
        data = await Runner.run(extraction_agent, result)
        extracted_data.append(data.final_output)
    
    return ProcessedResults(companies=extracted_data)
```

### 4. Multi-Source Search Strategy

```python
class MultiSourceSearchStrategy:
    """Implement diverse search strategies for comprehensive coverage."""
    
    async def execute_search_strategy(self, criteria: SearchCriteria) -> List[Company]:
        searches = []
        
        # Industry databases
        searches.append(self._search_industry_databases(criteria))
        
        # News and press releases
        searches.append(self._search_news_sources(criteria))
        
        # Social media and professional networks
        searches.append(self._search_social_platforms(criteria))
        
        # Technology identification
        searches.append(self._search_tech_stack(criteria))
        
        # Execute all searches in parallel
        results = await asyncio.gather(*searches)
        
        # Deduplicate and merge results
        return self._merge_and_deduplicate(results)
```

## Parallel Contact Discovery Implementation

### 1. Contact Discovery Architecture

```python
class ContactDiscoverySystem:
    """Parallel system for finding decision-maker contacts."""
    
    def __init__(self):
        self.contact_finder = contact_finder_agent
        self.enrichment_agent = contact_enrichment_agent
        self.max_concurrent = 20  # Higher limit for contact searches
        
    async def discover_contacts_batch(
        self, 
        companies: List[CompanyProfile]
    ) -> Dict[str, List[Contact]]:
        """Find contacts for multiple companies in parallel."""
        
        # Create semaphore for rate limiting
        semaphore = asyncio.Semaphore(self.max_concurrent)
        
        # Create tasks for all companies
        tasks = [
            self._find_company_contacts(company, semaphore)
            for company in companies
        ]
        
        # Execute with progress tracking
        results = {}
        for company, task in zip(companies, asyncio.as_completed(tasks)):
            try:
                contacts = await task
                results[company.name] = contacts
                print(f"✓ Found {len(contacts)} contacts for {company.name}")
            except Exception as e:
                print(f"✗ Failed to find contacts for {company.name}: {e}")
                results[company.name] = []
        
        return results
    
    async def _find_company_contacts(
        self, 
        company: CompanyProfile,
        semaphore: asyncio.Semaphore
    ) -> List[Contact]:
        """Find contacts for a single company."""
        
        async with semaphore:
            # Step 1: Find potential contacts
            search_query = f"""
            Find key decision makers at {company.name}:
            - Marketing leadership (CMO, VP Marketing, Marketing Director)
            - Growth/Revenue leadership
            - Digital transformation leaders
            Include LinkedIn profiles and contact information
            """
            
            result = await Runner.run(self.contact_finder, search_query)
            contacts = result.final_output.contacts if result.final_output else []
            
            # Step 2: Enrich contact information
            enriched_contacts = []
            for contact in contacts:
                enriched = await self._enrich_contact(contact, company)
                enriched_contacts.append(enriched)
            
            return enriched_contacts
```

### 2. Contact Enrichment Pipeline

```python
class ContactEnrichmentPipeline:
    """Enrich contact profiles with additional information."""
    
    async def enrich_contacts(
        self,
        contacts: List[BasicContact],
        company: CompanyProfile
    ) -> List[EnrichedContact]:
        """Enrich contact profiles in parallel."""
        
        enrichment_tasks = [
            self._enrich_single_contact(contact, company)
            for contact in contacts
        ]
        
        enriched = await asyncio.gather(*enrichment_tasks)
        
        # Filter out failed enrichments
        return [c for c in enriched if c is not None]
    
    async def _enrich_single_contact(
        self,
        contact: BasicContact,
        company: CompanyProfile
    ) -> Optional[EnrichedContact]:
        """Enrich a single contact profile."""
        
        try:
            enrichment_query = f"""
            Enrich contact profile for {contact.name} at {company.name}:
            - Current role and responsibilities
            - Professional background and experience
            - Recent activities, posts, or speaking engagements
            - Best channels for outreach
            - Potential pain points based on role
            """
            
            result = await Runner.run(
                contact_enrichment_agent,
                enrichment_query
            )
            
            return result.final_output
        except Exception as e:
            print(f"Failed to enrich {contact.name}: {e}")
            return None
```

### 3. Parallel Processing Optimization

```python
class OptimizedParallelProcessor:
    """Optimized parallel processing for large-scale operations."""
    
    def __init__(self):
        self.worker_pool_size = 20
        self.batch_size = 10
        self.rate_limit_delay = 0.5
        
    async def process_companies_optimized(
        self,
        companies: List[str],
        operation: Callable
    ) -> List[Any]:
        """Process companies with optimized parallelization."""
        
        # Create work queue
        queue = asyncio.Queue()
        for company in companies:
            await queue.put(company)
        
        # Create worker tasks
        workers = [
            asyncio.create_task(self._worker(queue, operation))
            for _ in range(self.worker_pool_size)
        ]
        
        # Wait for all work to complete
        await queue.join()
        
        # Cancel workers
        for worker in workers:
            worker.cancel()
        
        # Gather results
        results = []
        for worker in workers:
            try:
                result = await worker
                if result:
                    results.extend(result)
            except asyncio.CancelledError:
                pass
        
        return results
    
    async def _worker(self, queue: asyncio.Queue, operation: Callable):
        """Worker task for processing queue items."""
        
        results = []
        while True:
            try:
                # Get item from queue
                item = await queue.get()
                
                # Process item
                result = await operation(item)
                results.append(result)
                
                # Mark as done
                queue.task_done()
                
                # Rate limiting
                await asyncio.sleep(self.rate_limit_delay)
                
            except asyncio.CancelledError:
                break
            except Exception as e:
                print(f"Worker error: {e}")
                queue.task_done()
        
        return results
```

## Complete Implementation Example

### Full Zebra Hunting System

```python
# zebra_hunter.py
import asyncio
from typing import List, Dict, Optional
from datetime import datetime
from pydantic import BaseModel, Field
from agents import Agent, Runner, trace, custom_span
from agents.tools import WebSearchTool
from rich.console import Console
from rich.progress import Progress

# Data Models
class ZebraCriteria(BaseModel):
    industries: List[str]
    company_size_min: int = 50
    company_size_max: int = 500
    technologies: List[str] = []
    growth_indicators: List[str] = []
    geographic_regions: List[str] = []
    
class CompanyProfile(BaseModel):
    name: str
    website: str
    industry: str
    employee_count_estimate: Optional[str]
    funding_stage: Optional[str]
    technologies_used: List[str] = []
    recent_news: List[str] = []
    zebra_score: float = 0.0
    
class Contact(BaseModel):
    name: str
    title: str
    company: str
    linkedin_url: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    outreach_priority: int = Field(ge=1, le=5)

class ZebraHuntingSystem:
    """Complete zebra hunting implementation."""
    
    def __init__(self):
        self.console = Console()
        self.setup_agents()
        
    def setup_agents(self):
        """Initialize all agents."""
        
        self.discovery_agent = Agent(
            name="CompanyDiscovery",
            instructions="""Find companies matching the given criteria.
            Focus on growth-stage companies with strong indicators.""",
            model="gpt-4o",
            tools=[WebSearchTool()],
            output_type=List[CompanyProfile]
        )
        
        self.qualification_agent = Agent(
            name="CompanyQualification",
            instructions="""Analyze companies for zebra fit.
            Research business model, growth, and technology adoption.""",
            model="gpt-4o",
            tools=[WebSearchTool()],
            output_type=CompanyProfile
        )
        
        self.contact_finder = Agent(
            name="ContactFinder",
            instructions="""Find 2-4 decision makers in marketing/growth roles.
            Include LinkedIn and contact information when available.""",
            model="gpt-4o",
            tools=[WebSearchTool()],
            output_type=List[Contact]
        )
    
    async def hunt_zebras(
        self,
        criteria: ZebraCriteria,
        target_count: int = 50
    ) -> Dict[str, Any]:
        """Main entry point for zebra hunting."""
        
        with trace("Zebra Hunting Session"):
            # Phase 1: Discovery
            self.console.print("[bold blue]Phase 1: Discovering potential zebras...[/]")
            companies = await self._discover_phase(criteria, target_count)
            
            # Phase 2: Qualification
            self.console.print(f"[bold blue]Phase 2: Qualifying {len(companies)} companies...[/]")
            qualified = await self._qualification_phase(companies)
            
            # Phase 3: Contact Discovery
            self.console.print("[bold blue]Phase 3: Finding contacts for top companies...[/]")
            contacts = await self._contact_discovery_phase(qualified[:20])
            
            # Phase 4: Report Generation
            report = self._generate_report(qualified, contacts)
            
            return report
    
    async def _discover_phase(
        self,
        criteria: ZebraCriteria,
        target_count: int
    ) -> List[CompanyProfile]:
        """Discover potential zebra companies."""
        
        with custom_span("Discovery Phase"):
            # Generate search queries
            search_queries = self._generate_search_queries(criteria)
            
            # Execute searches in parallel
            companies = []
            with Progress() as progress:
                task = progress.add_task(
                    "Discovering companies...",
                    total=len(search_queries)
                )
                
                for query in search_queries:
                    result = await Runner.run(
                        self.discovery_agent,
                        f"Find companies: {query}"
                    )
                    if result.final_output:
                        companies.extend(result.final_output)
                    progress.advance(task)
                    
                    if len(companies) >= target_count:
                        break
            
            # Deduplicate
            unique_companies = self._deduplicate_companies(companies)
            return unique_companies[:target_count]
    
    async def _qualification_phase(
        self,
        companies: List[CompanyProfile]
    ) -> List[CompanyProfile]:
        """Qualify and score companies."""
        
        with custom_span("Qualification Phase"):
            qualified = []
            
            # Process in batches
            batch_size = 10
            for i in range(0, len(companies), batch_size):
                batch = companies[i:i+batch_size]
                batch_results = await self._qualify_batch(batch)
                qualified.extend(batch_results)
            
            # Sort by score
            qualified.sort(key=lambda x: x.zebra_score, reverse=True)
            return qualified
    
    async def _contact_discovery_phase(
        self,
        companies: List[CompanyProfile]
    ) -> Dict[str, List[Contact]]:
        """Find contacts for top companies."""
        
        with custom_span("Contact Discovery Phase"):
            contacts = {}
            
            # Parallel contact discovery
            tasks = [
                self._find_contacts(company)
                for company in companies
            ]
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            for company, result in zip(companies, results):
                if isinstance(result, Exception):
                    self.console.print(f"[red]Failed for {company.name}: {result}[/]")
                    contacts[company.name] = []
                else:
                    contacts[company.name] = result
            
            return contacts
    
    async def _find_contacts(self, company: CompanyProfile) -> List[Contact]:
        """Find contacts for a single company."""
        
        result = await Runner.run(
            self.contact_finder,
            f"Find marketing/growth decision makers at {company.name} ({company.website})"
        )
        return result.final_output if result.final_output else []
    
    def _generate_report(
        self,
        companies: List[CompanyProfile],
        contacts: Dict[str, List[Contact]]
    ) -> Dict[str, Any]:
        """Generate final report."""
        
        return {
            "summary": {
                "total_companies_found": len(companies),
                "companies_with_contacts": len([c for c in contacts.values() if c]),
                "total_contacts_found": sum(len(c) for c in contacts.values()),
                "timestamp": datetime.now().isoformat()
            },
            "top_zebras": companies[:20],
            "contacts": contacts,
            "recommendations": self._generate_recommendations(companies, contacts)
        }
    
    def _generate_recommendations(
        self,
        companies: List[CompanyProfile],
        contacts: Dict[str, List[Contact]]
    ) -> List[str]:
        """Generate actionable recommendations."""
        
        recommendations = []
        
        # High-priority companies with contacts
        for company in companies[:10]:
            if company.name in contacts and contacts[company.name]:
                recommendations.append(
                    f"Priority outreach: {company.name} - "
                    f"{len(contacts[company.name])} contacts found, "
                    f"score: {company.zebra_score:.1f}/10"
                )
        
        return recommendations

# Usage
async def main():
    hunter = ZebraHuntingSystem()
    
    criteria = ZebraCriteria(
        industries=["SaaS", "Technology", "Healthcare"],
        company_size_min=50,
        company_size_max=500,
        technologies=["AI", "Machine Learning"],
        growth_indicators=["Series A", "Series B", "20% YoY growth"]
    )
    
    results = await hunter.hunt_zebras(criteria, target_count=50)
    
    # Save results
    import json
    with open("zebra_results.json", "w") as f:
        json.dump(results, f, indent=2, default=str)
    
    print(f"Found {results['summary']['total_companies_found']} potential zebras!")
    print(f"Identified {results['summary']['total_contacts_found']} contacts")

if __name__ == "__main__":
    asyncio.run(main())
```