import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json } from "drizzle-orm/mysql-core";

/**
 * Pipeline Runs Table
 * Tracks each execution of the multi-step pipeline
 */
export const pipelineRuns = mysqlTable("pipeline_runs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  seedInput: text("seedInput").notNull(), // Initial user input that seeds the pipeline
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  currentStep: int("currentStep").default(0).notNull(),
  totalSteps: int("totalSteps").notNull(), // e.g., 30 for a 30-step pipeline
  errorMessage: text("errorMessage"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PipelineRun = typeof pipelineRuns.$inferSelect;
export type InsertPipelineRun = typeof pipelineRuns.$inferInsert;

/**
 * Pipeline Steps Table
 * Tracks individual step execution within a pipeline run
 */
export const pipelineSteps = mysqlTable("pipeline_steps", {
  id: int("id").autoincrement().primaryKey(),
  runId: int("runId").notNull(),
  stepNumber: int("stepNumber").notNull(), // 1-30
  stepName: varchar("stepName", { length: 255 }).notNull(),
  module: varchar("module", { length: 64 }).notNull(), // e.g., "pain_extraction", "strategist", "vsl_generation"
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  output: text("output"), // LLM output or structured result
  errorMessage: text("errorMessage"),
  metadata: json("metadata"), // Additional step-specific data
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PipelineStep = typeof pipelineSteps.$inferSelect;
export type InsertPipelineStep = typeof pipelineSteps.$inferInsert;

/**
 * Generated Assets Table
 * Stores all generated outputs (VSL scripts, landing pages, nurture sequences, etc.)
 */
export const generatedAssets = mysqlTable("generated_assets", {
  id: int("id").autoincrement().primaryKey(),
  runId: int("runId").notNull(),
  userId: int("userId").notNull(),
  assetType: varchar("assetType", { length: 64 }).notNull(), // e.g., "vsl_script", "landing_page", "nurture_sequence", "hook_variations"
  title: varchar("title", { length: 512 }).notNull(),
  content: text("content").notNull(), // Full asset content (markdown, HTML, JSON, etc.)
  metadata: json("metadata"), // Asset-specific metadata
  fileKey: varchar("fileKey", { length: 255 }), // S3 storage key if persisted
  fileUrl: varchar("fileUrl", { length: 512 }), // Presigned S3 URL or manus-storage URL
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GeneratedAsset = typeof generatedAssets.$inferSelect;
export type InsertGeneratedAsset = typeof generatedAssets.$inferInsert;
