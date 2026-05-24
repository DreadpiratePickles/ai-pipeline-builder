# AI Pipeline Architecture Guide

This guide explains the core architecture patterns for building multi-step AI pipelines with real-time progress tracking.

## Core Concepts

### Pipeline Run
A **pipeline run** is a single end-to-end execution triggered by a user input (seed). Each run:
- Has a unique `runId`
- Tracks overall progress (currentStep / totalSteps)
- Can be in one of four states: `pending`, `running`, `completed`, `failed`
- Stores the original seed input for reference

### Pipeline Steps
A **pipeline step** is an individual unit of work within a run. Each step:
- Has a `stepNumber` (1, 2, 3, ..., N)
- Belongs to a `module` (e.g., "recon", "strategist", "vsl_generation")
- Can be executed independently or sequentially
- Produces an `output` (LLM result, structured data, etc.)
- Can fail independently without stopping the entire pipeline (depending on your error handling)

### Modules
A **module** is a logical grouping of related steps. For example:
- **Recon Module** (steps 1–5): Market discovery, competitor analysis, ICP identification
- **Strategist Module** (steps 6–20): Multi-step offer valuation and positioning
- **Asset Generation Module** (steps 21–30): VSL, landing page, nurture sequences

Modules help organize the UI and provide semantic meaning to the pipeline.

## Database Schema

### `pipeline_runs` Table
```sql
CREATE TABLE pipeline_runs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  seedInput TEXT NOT NULL,
  status ENUM('pending', 'running', 'completed', 'failed'),
  currentStep INT DEFAULT 0,
  totalSteps INT NOT NULL,
  errorMessage TEXT,
  completedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);
```

### `pipeline_steps` Table
```sql
CREATE TABLE pipeline_steps (
  id INT PRIMARY KEY AUTO_INCREMENT,
  runId INT NOT NULL,
  stepNumber INT NOT NULL,
  stepName VARCHAR(255) NOT NULL,
  module VARCHAR(64) NOT NULL,
  status ENUM('pending', 'running', 'completed', 'failed'),
  output TEXT,
  errorMessage TEXT,
  metadata JSON,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW(),
  FOREIGN KEY (runId) REFERENCES pipeline_runs(id)
);
```

### `generated_assets` Table
```sql
CREATE TABLE generated_assets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  runId INT NOT NULL,
  userId INT NOT NULL,
  assetType VARCHAR(64) NOT NULL,
  title VARCHAR(512) NOT NULL,
  content LONGTEXT NOT NULL,
  metadata JSON,
  fileKey VARCHAR(255),
  fileUrl VARCHAR(512),
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW(),
  FOREIGN KEY (runId) REFERENCES pipeline_runs(id)
);
```

## Execution Flow

### 1. User Initiates Pipeline
User enters seed input and clicks "Launch". The frontend calls `pipeline.start` mutation:

```typescript
const result = await trpc.pipeline.start.mutateAsync({ seedInput: "..." });
// Returns: { runId: 1 }
```

### 2. Backend Creates Run Record
The backend creates a `pipeline_runs` record with status `pending`:

```typescript
const runId = await createPipelineRun({
  userId,
  seedInput,
  status: "pending",
  currentStep: 0,
  totalSteps: 30,
});
```

### 3. Async Pipeline Execution Begins
The backend **immediately returns** the runId to the frontend (fire-and-forget pattern). The pipeline execution runs asynchronously in the background:

```typescript
executePipelineAsync(runId, userId, seedInput).catch(err => {
  console.error("Pipeline failed:", err);
});
```

### 4. Frontend Polls for Status
The frontend polls `pipeline.getStatus` every 2 seconds to fetch:
- Current run status and progress
- All step records with their outputs

```typescript
const { data: runData } = trpc.pipeline.getStatus.useQuery(
  { runId },
  { refetchInterval: 2000 }
);
```

### 5. Backend Executes Steps Sequentially
For each step in the pipeline:
1. Create a `pipeline_steps` record with status `running`
2. Call LLM (or other AI service) with step-specific prompt
3. Update step record with output and status `completed`
4. Update run record with currentStep
5. Optionally create a `generated_assets` record

```typescript
for (const stepDef of PIPELINE_STEPS) {
  const stepId = await createPipelineStep({
    runId,
    stepNumber: stepDef.stepNumber,
    stepName: stepDef.stepName,
    module: stepDef.module,
    status: "running",
  });

  try {
    const result = await invokeLLM({ messages: [...] });
    const output = String(result.choices[0]?.message?.content ?? "");
    
    await updatePipelineStep(stepId, { status: "completed", output });
    await updatePipelineRun(runId, { currentStep: stepDef.stepNumber });
    
    if (shouldCreateAsset(stepDef.module)) {
      await createGeneratedAsset({ runId, userId, assetType: stepDef.module, content: output });
    }
  } catch (err) {
    await updatePipelineStep(stepId, { status: "failed", errorMessage: String(err) });
    throw err;
  }
}
```

### 6. Pipeline Completes
When all steps finish successfully:
- Update run status to `completed`
- Set completedAt timestamp
- Notify owner (optional)

If any step fails:
- Update run status to `failed`
- Store error message
- Notify owner of failure (optional)

## Real-Time Progress Visualization

### Frontend Polling Strategy
- Poll every 2 seconds when pipeline is running
- Stop polling when status is `completed` or `failed`
- Display current step number and progress percentage

### Progress Calculation
```typescript
const progress = Math.round((run.currentStep / run.totalSteps) * 100);
```

### Module-Level Progress
For UI that shows per-module progress:

```typescript
const modSteps = steps.filter(s => s.module === moduleKey);
const completed = modSteps.filter(s => s.status === "completed").length;
const modProgress = (completed / stepsPerModule) * 100;
```

## Error Handling

### Step-Level Errors
If a step fails:
1. Update step status to `failed`
2. Store error message in step record
3. Decide: continue pipeline or abort?
   - **Continue**: Skip to next step (resilient mode)
   - **Abort**: Stop pipeline immediately (strict mode)

### Pipeline-Level Errors
If the pipeline encounters a fatal error:
1. Update run status to `failed`
2. Store error message in run record
3. Notify owner (via `notifyOwner` helper)

### User Feedback
- Show error toast on frontend when step fails
- Display error message in step detail view
- Allow user to retry or continue

## Asset Generation

### When to Create Assets
Certain steps produce downloadable assets (VSL scripts, landing pages, etc.). Decide which steps should create assets:

```typescript
function shouldCreateAsset(module: string): boolean {
  const assetModules = ["vsl_generation", "landing_page", "nurture_sequences"];
  return assetModules.includes(module);
}
```

### Asset Storage Options
1. **Database Only** (simple): Store full content in `generated_assets.content` TEXT column
2. **Cloud Storage** (scalable): Upload to S3 via `storagePut`, store `fileKey` and `fileUrl`

### Asset Retrieval
- List all assets for a user: `assets.list` query
- Get specific asset: `assets.get` query
- Download asset: Return presigned URL or inline content

## Notifications

### Owner Notifications
Use the `notifyOwner` helper to alert the owner of important events:

```typescript
await notifyOwner({
  title: "Pipeline Complete: Run #123",
  content: "All 30 steps executed successfully for: SaaS Attribution Software",
});
```

### Trigger Points
- **On Completion**: Full pipeline finished successfully
- **On Failure**: Critical step failed or pipeline aborted
- **Optional**: Major milestone (e.g., halfway through)

## Performance Considerations

### Async Execution
- Always run the pipeline asynchronously (fire-and-forget)
- Return runId immediately to frontend
- Let backend process steps without blocking the API

### Polling Interval
- 2 seconds is a good default for user-facing dashboards
- Adjust based on step duration (faster steps = faster polling)
- Stop polling when pipeline completes to save bandwidth

### Database Indexing
Add indexes for common queries:
```sql
CREATE INDEX idx_pipeline_runs_userId ON pipeline_runs(userId);
CREATE INDEX idx_pipeline_steps_runId ON pipeline_steps(runId);
CREATE INDEX idx_generated_assets_runId ON generated_assets(runId);
CREATE INDEX idx_generated_assets_userId ON generated_assets(userId);
```

## Testing

### Unit Tests
Test individual procedures:
- `pipeline.start` creates run record
- `pipeline.getStatus` returns correct data
- `assets.list` filters by user

### Integration Tests
Test full pipeline flow:
- Start pipeline → Poll status → Verify completion
- Verify assets are created
- Verify notifications fire

### Load Testing
- Simulate multiple concurrent pipelines
- Monitor database performance
- Check for connection pool exhaustion
