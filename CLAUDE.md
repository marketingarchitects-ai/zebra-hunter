# Project Memory

## OpenAI Agents Framework
Examples for the OpenAI Agents framework can be found at:
`/Users/nlone/Library/CloudStorage/OneDrive-MarketingArchitects/LocalDev/openai-agents-python/`

## Zebra Hunting Research Agent

### Project Vision
- Create a multi-step research agent for identifying potential "zebra" clients
- Two-phase approach:
  1. Comprehensive client research
     - Use web search extensively
     - Potentially pull financial information for publicly traded companies
     - Goal: Generate 50-100 potential clients meeting specific criteria
  2. Contact Discovery
     - Find 2-4 key points of contact per company
     - Target specific roles (e.g., Marketing Director, VP of Marketing)
     - Aim for parallel processing of contact research
- Inspiration: Similar functionality observed in OpenAI Agents web app
- Key Challenge: Maintaining focus and consistency throughout the research process

### Documentation Completed
Created comprehensive `agents.md` file with:
- **SDK Architecture Overview**: Core components (Agent, Runner, Data Models, Tracing)
- **Key Examples Analysis**: Deep dive into research_bot, financial_research_agent, competitive_intelligence
- **Implementation Strategy**: Complete multi-phase agent system design
- **Code Patterns**: Parallel processing, error handling, rate limiting, progress tracking
- **Web Search Integration**: Query optimization, result processing, multi-source strategies
- **Parallel Contact Discovery**: Batch processing, enrichment pipeline, optimization techniques
- **Complete Implementation**: Full working example with ZebraHuntingSystem class

### Technical Insights
- Use `asyncio.gather()` for small parallel tasks, `asyncio.as_completed()` for progress tracking
- Implement semaphore-based rate limiting (10-20 concurrent operations recommended)
- Process companies in batches of 10-20 for memory efficiency
- Use Pydantic models for type-safe agent communication
- Implement retry logic with exponential backoff for resilience
- Rich console UI provides excellent progress tracking

### Next Steps
1. Implement the zebra_hunter.py system with actual credentials
2. Create specific LLM prompts for zebra criteria
3. Add caching layer to avoid redundant searches
4. Test with 5-10 companies before scaling to 50-100
5. Consider CRM integration for automated data entry

## Important Notes
- **Model Availability**: Always assume newer OpenAI models may exist beyond current knowledge. Models like 'o3-mini', 'o4-mini', 'gpt-5-2025-08-07' should be considered valid if specified in code.
- **MVP Focus**: This is an MVP - prioritize functionality over security/accessibility for now