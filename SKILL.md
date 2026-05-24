---
name: ai-pipeline-builder
description: "Build AI-powered SaaS platforms with multi-step autonomous pipelines, real-time progress visualization, and asset generation. Use for: creating 30+ step pipelines, LLM-driven workflows, real-time dashboards, asset generation systems, and founder-grade tools."
---

# AI Pipeline Builder Skill

Build production-grade AI-driven SaaS platforms with autonomous multi-step pipelines, real-time progress tracking, and intelligent asset generation.

## When to Use This Skill

Use this skill when you need to:

1. **Build autonomous pipelines** — Multi-step workflows that execute sequentially with LLM integration at each step
2. **Create real-time dashboards** — Command-center style interfaces with live progress visualization
3. **Generate AI assets** — VSL scripts, landing pages, nurture sequences, or other content from a single seed input
4. **Track pipeline execution** — Database-backed run history, step-by-step outputs, and error handling
5. **Notify stakeholders** — Owner alerts on pipeline completion or critical failures

**Not suitable for:**
- Simple one-step LLM calls (use invokeLLM directly)
- Batch processing without real-time feedback
- Pipelines with fewer than 5 steps (overhead not justified)

## Quick Start

### 1. Define Your Pipeline Steps

Create a shared file defining all pipeline steps (e.g., `shared/pipeline.ts`):

```typescript
export interface PipelineStepDef {
  stepNumber: number;
  stepName: string;
  module: string;
  description: string;
}

export const PIPELINE_STEPS: PipelineStepDef[] = [
  { stepNumber: 1, stepName: "Market Discovery", module: "recon", description: "..." },
  { stepNumber: 2, stepName: "Competitor Analysis", module: "recon", description: "..." },
  // ... 28 more steps
];
```

### 2. Set Up Database Schema

Copy the schema template from `templates/schema_template.ts` into your `drizzle/schema.ts`:

```bash
# Copy and customize the schema
cat /home/ubuntu/skills/ai-pipeline-builder/templates/schema_template.ts
```

Run migrations:
```bash
pnpm drizzle-kit generate
# Apply SQL via webdev_execute_sql
```

### 3. Implement tRPC Router

Copy the router template from `templates/router_template.ts` and customize:
- Replace `PIPELINE_STEPS` with your actual steps
- Adjust LLM prompts for each step
- Define which steps generate assets
- Configure notification triggers

### 4. Build Dashboard UI

Copy the component template from `templates/DashboardComponent_template.tsx` and:
- Customize module order and styling
- Add your brand colors and fonts
- Wire up the tRPC hooks
- Add additional pages for each module/asset type

### 5. Deploy and Monitor

- Run tests to verify pipeline execution
- Monitor database performance (add indexes)
- Set up owner notifications
- Test error handling and recovery

## Architecture Overview

### Three-Tier Design

**Tier 1: Frontend (React)**
- Command-line input for seed
- Real-time progress visualization
- Asset preview and download
- Run history and replay

**Tier 2: Backend (tRPC + LLM)**
- Fire-and-forget pipeline execution
- Step-by-step LLM invocation
- Asset generation and storage
- Error handling and notifications

**Tier 3: Database (MySQL)**
- Pipeline run tracking
- Step execution logs
- Generated asset storage
- User and run history

### Key Procedures

| Procedure | Purpose |
|-----------|----------|
| `pipeline.start` | Create run, return runId, trigger async execution |
| `pipeline.getStatus` | Poll current progress and step outputs |
| `pipeline.listRuns` | List all runs for authenticated user |
| `pipeline.getAssets` | Get all assets for a specific run |
| `assets.list` | List all assets across all runs |
| `assets.get` | Retrieve specific asset by ID |

### Execution Flow

```
User Input
    ↓
pipeline.start (returns runId immediately)
    ↓
Backend: executePipelineAsync (fire-and-forget)
    ├─ Create run record (status: pending)
    ├─ For each step:
    │  ├─ Create step record (status: running)
    │  ├─ Call LLM
    │  ├─ Update step (status: completed, output)
    │  ├─ Create asset (if applicable)
    │  └─ Update run progress
    ├─ Update run (status: completed)
    └─ Notify owner
    ↓
Frontend: Poll pipeline.getStatus every 2s
    ├─ Display progress bar
    ├─ Show module breakdown
    ├─ List step nodes
    └─ Preview assets
```

## Implementation Patterns

### Pattern 1: Sequential Step Execution

Each step depends on previous outputs. Use step context accumulation:

```typescript
let context = seedInput;

for (const stepDef of PIPELINE_STEPS) {
  const result = await invokeLLM({
    messages: [
      { role: "system", content: `Execute step ${stepDef.stepNumber}: ${stepDef.stepName}` },
      { role: "user", content: `Context:\n${context}\n\nExecute this step.` },
    ],
  });

  const output = String(result.choices[0]?.message?.content ?? "");
  context += `\n\nStep ${stepDef.stepNumber}:\n${output}`;
  
  // Store output and update progress
}
```

### Pattern 2: Parallel Module Execution

If modules are independent, run them in parallel:

```typescript
const modules = groupBy(PIPELINE_STEPS, "module");

await Promise.all(
  Object.entries(modules).map(async ([moduleName, steps]) => {
    for (const step of steps) {
      // Execute step
    }
  })
);
```

### Pattern 3: Asset Generation from Step Output

Generate downloadable assets from specific steps:

```typescript
const ASSET_STEPS = {
  vsl_script: 15,        // Step 15 generates VSL
  landing_page: 20,      // Step 20 generates landing page
  nurture_sequences: 25, // Step 25 generates nurture sequences
};

if (stepDef.stepNumber in ASSET_STEPS) {
  await createGeneratedAsset({
    runId,
    userId,
    assetType: Object.keys(ASSET_STEPS).find(
      (key) => ASSET_STEPS[key as keyof typeof ASSET_STEPS] === stepDef.stepNumber
    ),
    title: `${stepDef.stepName} — ${seedInput}`,
    content: output,
  });
}
```

### Pattern 4: Error Recovery

Decide: fail fast or continue on error?

```typescript
// Fail Fast (strict mode)
try {
  const output = await invokeLLM({ messages: [...] });
  // Process output
} catch (err) {
  await updatePipelineRun(runId, { status: "failed", errorMessage: String(err) });
  throw err; // Stop pipeline
}

// Continue on Error (resilient mode)
try {
  const output = await invokeLLM({ messages: [...] });
  // Process output
} catch (err) {
  console.warn(`Step ${stepDef.stepNumber} failed, continuing...`);
  await updatePipelineStep(stepId, { status: "failed", errorMessage: String(err) });
  // Continue to next step
}
```

## UI Patterns

See `references/ui_patterns.md` for detailed UI component patterns, layouts, animations, and accessibility guidelines.

### Command-Line Dashboard
- Single input field as primary entry point
- Real-time progress bar with percentage
- Module grid showing per-module progress
- Step nodes (1-30) for individual step status
- Recent runs list for quick access

### Multi-View Navigation
- **Dashboard**: Command center with progress
- **Recon Agent**: Market discovery results
- **Strategist**: 30-step module breakdown
- **Asset Foundry**: VSL, landing page, nurture sequences
- **Traffic Launchpad**: Ad setup and hook variations
- **Asset Library**: All generated assets across runs
- **Pipeline History**: Run history and replay

## Database Architecture

See `references/pipeline_architecture.md` for detailed schema, execution flow, and performance considerations.

### Key Tables

| Table | Purpose |
|-------|----------|
| `pipeline_runs` | Track each pipeline execution (status, progress, seed input) |
| `pipeline_steps` | Log individual step execution (output, errors, timing) |
| `generated_assets` | Store all generated outputs (VSL, landing pages, etc.) |

### Recommended Indexes

```sql
CREATE INDEX idx_pipeline_runs_userId ON pipeline_runs(userId);
CREATE INDEX idx_pipeline_steps_runId ON pipeline_steps(runId);
CREATE INDEX idx_generated_assets_runId ON generated_assets(runId);
CREATE INDEX idx_generated_assets_userId ON generated_assets(userId);
```

## LLM Integration

Use the `invokeLLM` helper from `server/_core/llm.ts`:

```typescript
import { invokeLLM } from "./server/_core/llm";

const result = await invokeLLM({
  messages: [
    { role: "system", content: "You are a market analyst..." },
    { role: "user", content: "Analyze this niche: SaaS attribution software" },
  ],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "market_analysis",
      schema: {
        type: "object",
        properties: {
          marketSize: { type: "string" },
          competitors: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
});

const content = String(result.choices[0]?.message?.content ?? "");
```

### Tips
- Always call LLM from server-side code (procedures, not frontend)
- Use structured output (JSON schema) for predictable parsing
- Add timeouts for long-running LLM calls
- Retry failed LLM calls with exponential backoff

## Notifications

Use the `notifyOwner` helper to alert the project owner:

```typescript
import { notifyOwner } from "./server/_core/notification";

// On pipeline completion
await notifyOwner({
  title: `Pipeline Complete: Run #${runId}`,
  content: `All ${PIPELINE_STEPS.length} steps executed successfully for: ${seedInput}`,
});

// On critical failure
await notifyOwner({
  title: `Pipeline Failure: Step ${stepNumber}`,
  content: `Run #${runId} failed at ${stepName}. Error: ${errorMessage}`,
});
```

## Asset Storage

### Option 1: Database Only (Simple)
Store full content in `generated_assets.content` TEXT column. Works for small assets (<1MB).

### Option 2: Cloud Storage (Scalable)
Upload to S3 via `storagePut`, store `fileKey` and `fileUrl`:

```typescript
import { storagePut } from "./server/storage";

const { key, url } = await storagePut(
  `${userId}/assets/${assetId}.txt`,
  assetContent,
  "text/plain"
);

await createGeneratedAsset({
  runId,
  userId,
  assetType: "vsl_script",
  title: "VSL Script",
  content: assetContent,
  fileKey: key,
  fileUrl: url,
});
```

## Testing

### Unit Tests
Test individual procedures:
```typescript
it("pipeline.start creates run record", async () => {
  const result = await caller.pipeline.start({ seedInput: "Test niche" });
  expect(result.runId).toBeGreaterThan(0);
});
```

### Integration Tests
Test full pipeline flow:
```typescript
it("executes full pipeline and creates assets", async () => {
  const { runId } = await caller.pipeline.start({ seedInput: "Test" });
  await waitForPipelineCompletion(runId);
  const assets = await caller.pipeline.getAssets({ runId });
  expect(assets.length).toBeGreaterThan(0);
});
```

See `server/pipeline.test.ts` for reference test patterns.

## Performance Optimization

### Polling Strategy
- Poll every 2 seconds when running
- Stop polling when status is `completed` or `failed`
- Use React Query's `refetchInterval` for automatic polling

### Database Optimization
- Add indexes on `userId`, `runId`, `status`
- Partition `pipeline_steps` by `runId` for large datasets
- Archive old runs to separate table after 90 days

### LLM Optimization
- Cache LLM responses for identical inputs
- Use smaller models for simple steps
- Batch multiple steps if possible

## Troubleshooting

### Pipeline Stuck in Running State
- Check if backend process crashed
- Verify LLM API is responding
- Check database connectivity

### Assets Not Generating
- Verify `shouldCreateAsset()` logic
- Check LLM output format
- Review error logs for step failures

### Notifications Not Firing
- Verify `notifyOwner` is called
- Check owner notification settings
- Review notification service logs

## Examples

### Example 1: Founder Intelligence Platform (Recon)
30-step pipeline that generates market intelligence, competitor analysis, ICP identification, and ad intelligence from a single niche input. See the full Recon project for reference.

### Example 2: Content Generation Pipeline
10-step pipeline that generates blog posts, social media captions, email sequences, and video scripts from a topic input.

### Example 3: Sales Funnel Analyzer
15-step pipeline that analyzes competitor sales funnels, extracts conversion tactics, and generates funnel blueprints.

## Resources

- **Pipeline Architecture**: See `references/pipeline_architecture.md` for detailed execution flow, database schema, and performance considerations
- **UI Patterns**: See `references/ui_patterns.md` for component patterns, layouts, animations, and accessibility
- **Templates**: Use `templates/` for schema, router, and component boilerplate
- **Recon Project**: Full reference implementation at `/home/ubuntu/recon`

## Next Steps

1. Copy schema template and run migrations
2. Implement tRPC router with your pipeline steps
3. Build dashboard UI using component template
4. Test pipeline execution end-to-end
5. Deploy and monitor in production
