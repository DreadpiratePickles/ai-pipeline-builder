import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Loader2, Zap, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/**
 * Pipeline Dashboard Component Template
 * 
 * This is a starter template for building a command-center style dashboard
 * that visualizes a multi-step pipeline with real-time progress updates.
 * 
 * Customize:
 * - MODULE_ORDER: Define your pipeline modules and their step ranges
 * - PIPELINE_STEPS: Import from your shared pipeline definitions
 * - Command prompt placeholder text
 * - Progress visualization styling
 */

const MODULE_ORDER = [
  { key: "module_1", label: "Module 1", range: "01–05", color: "cyan" },
  { key: "module_2", label: "Module 2", range: "06–10", color: "magenta" },
  // Add more modules as needed
];

export default function PipelineDashboard() {
  const [, navigate] = useLocation();
  const [input, setInput] = useState("");
  const [activeRunId, setActiveRunId] = useState<number | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const startPipeline = trpc.pipeline.start.useMutation();
  const { data: runData, refetch } = trpc.pipeline.getStatus.useQuery(
    { runId: activeRunId! },
    { enabled: !!activeRunId, refetchInterval: 2000 }
  );
  const { data: recentRuns } = trpc.pipeline.listRuns.useQuery();

  const handleLaunch = async () => {
    if (!input.trim() || isLaunching) return;
    setIsLaunching(true);
    try {
      const result = await startPipeline.mutateAsync({ seedInput: input.trim() });
      setActiveRunId(result.runId);
      toast.success(`Pipeline #${result.runId} initiated`);
    } catch (err: any) {
      toast.error("Launch failed", { description: err.message });
    } finally {
      setIsLaunching(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleLaunch();
    }
  };

  const steps = runData?.steps ?? [];
  const run = runData?.run;
  const progress = run ? Math.round((run.currentStep / run.totalSteps) * 100) : 0;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-border px-6 py-3 flex items-center justify-between shrink-0">
        <div>
          <div className="error-code mb-0.5">CONTROL ROOM</div>
          <h1 className="text-sm font-bold tracking-wider">PIPELINE DASHBOARD</h1>
        </div>
        <div className="flex items-center gap-3">
          {run && (
            <div className={cn(
              "status-badge",
              run.status === "running"   && "bg-primary/10 text-primary border border-primary/30",
              run.status === "completed" && "bg-green-500/10 text-green-400 border border-green-500/30",
              run.status === "failed"    && "bg-destructive/10 text-destructive border border-destructive/30",
            )}>
              {run.status === "running" && <Loader2 size={8} className="inline mr-1 animate-spin" />}
              {run.status.toUpperCase()}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* Command Line Input */}
        <div className="terminal-card p-5">
          <div className="error-code mb-3">COMMAND_LINE // SINGLE ENTRY POINT</div>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter your seed input..."
                className="command-input w-full px-4 py-3 text-sm rounded-sm"
                disabled={isLaunching || run?.status === "running"}
              />
            </div>
            <button
              onClick={handleLaunch}
              disabled={!input.trim() || isLaunching || run?.status === "running"}
              className={cn(
                "px-5 py-3 font-mono text-xs font-bold tracking-widest transition-all duration-200 flex items-center gap-2 shrink-0",
                "bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              {isLaunching ? (
                <><Loader2 size={12} className="animate-spin" /> INITIATING</>
              ) : (
                <><Zap size={12} /> LAUNCH</>
              )}
            </button>
          </div>
        </div>

        {/* Pipeline Progress */}
        {activeRunId && (
          <div className="terminal-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="error-code">PIPELINE_PROGRESS // RUN #{activeRunId}</div>
              {run && (
                <div className="font-mono text-xs text-muted-foreground">
                  STEP {run.currentStep}/{run.totalSteps} // {progress}%
                </div>
              )}
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-surface-2 rounded-full mb-5 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Module grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {MODULE_ORDER.map((mod) => {
                const modSteps = steps.filter((s) => s.module === mod.key);
                const completed = modSteps.filter((s) => s.status === "completed").length;
                const total = 5;
                const modProgress = (completed / total) * 100;

                return (
                  <div key={mod.key} className="p-3 border border-border bg-surface-1 rounded-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span className="error-code" style={{ fontSize: "0.6rem" }}>{mod.range}</span>
                      <span className="error-code" style={{ fontSize: "0.6rem" }}>{completed}/{total}</span>
                    </div>
                    <div className="text-xs font-mono font-medium mb-2">{mod.label}</div>
                    <div className="h-0.5 bg-surface-3 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-500"
                        style={{ width: `${modProgress}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent Runs */}
        {recentRuns && recentRuns.length > 0 && (
          <div className="terminal-card p-5">
            <div className="error-code mb-4">RECENT_RUNS // HISTORY</div>
            <div className="space-y-2">
              {recentRuns.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  onClick={() => setActiveRunId(r.id)}
                  className="flex items-center gap-4 p-3 border border-border hover:border-primary/30 transition-all cursor-pointer rounded-sm"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono truncate">{r.seedInput}</div>
                    <div className="error-code">{new Date(r.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="error-code">RUN #{r.id}</span>
                    <span className="status-badge">{r.status.toUpperCase()}</span>
                    <ChevronRight size={12} className="text-muted-foreground" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
