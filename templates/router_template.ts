import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import {
  createPipelineRun,
  getPipelineRun,
  updatePipelineRun,
  listPipelineRunsByUser,
  createPipelineStep,
  getStepsByRunId,
  updatePipelineStep,
  createGeneratedAsset,
  getAssetsByRunId,
  getAssetsByUserId,
  getAssetById,
} from "./db";

const PIPELINE_STEPS = [
  // Define your pipeline steps here
  // Example: { stepNumber: 1, stepName: "Market Discovery", module: "recon" }
];

export const appRouter = router({
  system: systemRouter, // Your existing system router

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      // Your logout logic
      return { success: true } as const;
    }),
  }),

  pipeline: router({
    /**
     * Start a new pipeline run
     * Validates input, creates run record, and initiates async execution
     */
    start: protectedProcedure
      .input(z.object({ seedInput: z.string().min(3).max(500) }))
      .mutation(async ({ ctx, input }) => {
        const { seedInput } = input;
        const userId = ctx.user.id;

        // Create pipeline run record
        const runId = await createPipelineRun({
          userId,
          seedInput,
          status: "pending",
          currentStep: 0,
          totalSteps: PIPELINE_STEPS.length,
        });

        // Trigger async pipeline execution (fire-and-forget)
        executePipelineAsync(runId, userId, seedInput).catch((err) => {
          console.error(`[Pipeline ${runId}] Execution failed:`, err);
        });

        return { runId };
      }),

    /**
     * Get current status and all steps for a pipeline run
     */
    getStatus: protectedProcedure
      .input(z.object({ runId: z.number() }))
      .query(async ({ ctx, input }) => {
        const run = await getPipelineRun(input.runId);
        if (!run || run.userId !== ctx.user.id) {
          throw new Error("Run not found or unauthorized");
        }

        const steps = await getStepsByRunId(input.runId);
        return { run, steps };
      }),

    /**
     * List all pipeline runs for the authenticated user
     */
    listRuns: protectedProcedure.query(async ({ ctx }) => {
      return listPipelineRunsByUser(ctx.user.id);
    }),

    /**
     * Get all generated assets for a pipeline run
     */
    getAssets: protectedProcedure
      .input(z.object({ runId: z.number() }))
      .query(async ({ ctx, input }) => {
        const run = await getPipelineRun(input.runId);
        if (!run || run.userId !== ctx.user.id) {
          throw new Error("Run not found or unauthorized");
        }

        return getAssetsByRunId(input.runId);
      }),
  }),

  assets: router({
    /**
     * List all assets for the authenticated user
     */
    list: protectedProcedure.query(async ({ ctx }) => {
      return getAssetsByUserId(ctx.user.id);
    }),

    /**
     * Get a specific asset by ID
     */
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const asset = await getAssetById(input.id);
        if (!asset || asset.userId !== ctx.user.id) {
          throw new Error("Asset not found or unauthorized");
        }
        return asset;
      }),
  }),
});

/**
 * Main pipeline execution function
 * This runs asynchronously and orchestrates all steps
 */
async function executePipelineAsync(runId: number, userId: number, seedInput: string) {
  try {
    await updatePipelineRun(runId, { status: "running", currentStep: 0 });

    for (const stepDef of PIPELINE_STEPS) {
      // Create step record
      const stepId = await createPipelineStep({
        runId,
        stepNumber: stepDef.stepNumber,
        stepName: stepDef.stepName,
        module: stepDef.module,
        status: "running",
      });

      try {
        // Call LLM for step execution
        const result = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `You are executing step ${stepDef.stepNumber} of a multi-step pipeline: ${stepDef.stepName}. Provide structured, actionable output.`,
            },
            {
              role: "user",
              content: `Seed input: ${seedInput}\n\nExecute this step and return the result.`,
            },
          ],
        });

        const output = String(result.choices[0]?.message?.content ?? "");

        // Update step with output
        await updatePipelineStep(stepId, {
          status: "completed",
          output,
        });

        // Update run progress
        await updatePipelineRun(runId, { currentStep: stepDef.stepNumber });

        // Optionally create asset from output
        if (shouldCreateAsset(stepDef.module)) {
          await createGeneratedAsset({
            runId,
            userId,
            assetType: stepDef.module,
            title: `${stepDef.stepName} — ${seedInput}`,
            content: output,
          });
        }
      } catch (stepErr) {
        console.error(`[Pipeline ${runId}] Step ${stepDef.stepNumber} failed:`, stepErr);
        await updatePipelineStep(stepId, {
          status: "failed",
          errorMessage: String(stepErr),
        });

        // Notify owner of critical failure
        await notifyOwner({
          title: `Pipeline Failure: Step ${stepDef.stepNumber}`,
          content: `Run #${runId} failed at ${stepDef.stepName}. Error: ${String(stepErr)}`,
        });

        throw stepErr;
      }
    }

    // Mark pipeline as completed
    await updatePipelineRun(runId, {
      status: "completed",
      currentStep: PIPELINE_STEPS.length,
      completedAt: new Date(),
    });

    // Notify owner of successful completion
    await notifyOwner({
      title: `Pipeline Complete: Run #${runId}`,
      content: `All ${PIPELINE_STEPS.length} steps executed successfully for: ${seedInput}`,
    });
  } catch (err) {
    console.error(`[Pipeline ${runId}] Fatal error:`, err);
    await updatePipelineRun(runId, {
      status: "failed",
      errorMessage: String(err),
    });
  }
}

/**
 * Determine if a step should generate a downloadable asset
 */
function shouldCreateAsset(module: string): boolean {
  const assetModules = ["vsl_generation", "landing_page", "nurture_sequences", "hook_variations", "ad_setup"];
  return assetModules.includes(module);
}

export type AppRouter = typeof appRouter;
