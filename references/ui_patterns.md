# UI Patterns for AI Pipeline Dashboards

This guide covers proven UI patterns for visualizing multi-step pipelines with real-time progress.

## Design Principles

### 1. Command-Centric Entry Point
The dashboard should feature a single, prominent command-line input as the primary entry point:
- Large, centered input field
- Clear placeholder text ("Enter your niche...", "Describe your product...")
- Single "LAUNCH" button
- Monospace font for technical feel

### 2. Real-Time Progress Visualization
Show pipeline progress at multiple levels:
- **Overall progress bar**: Percentage and step count (e.g., "15/30 steps")
- **Module-level progress**: Grid showing each module's completion
- **Step nodes**: Individual numbered boxes for each step (1-30)

### 3. Status Indicators
Use consistent visual states for all elements:
- **Pending**: Muted gray, no animation
- **Running**: Bright primary color with pulse animation
- **Completed**: Green checkmark or filled state
- **Failed**: Red with error icon

### 4. Hierarchical Information
Organize information in layers:
- **Top level**: Overall run status and progress
- **Middle level**: Module breakdown with per-module progress
- **Bottom level**: Individual step details (click to expand)

## Component Patterns

### Command Input Panel
```tsx
<div className="terminal-card p-5">
  <div className="error-code mb-3">COMMAND_LINE // ENTRY POINT</div>
  <div className="flex gap-3">
    <input
      type="text"
      placeholder="Enter seed input..."
      className="command-input flex-1 px-4 py-3"
      onKeyDown={(e) => e.key === "Enter" && handleLaunch()}
    />
    <button onClick={handleLaunch} className="px-5 py-3 bg-primary">
      LAUNCH
    </button>
  </div>
</div>
```

### Progress Bar
```tsx
<div className="h-1 bg-surface-2 rounded-full overflow-hidden">
  <div
    className="h-full bg-primary transition-all duration-500"
    style={{ width: `${progress}%` }}
  />
</div>
<div className="mt-2 text-xs font-mono text-muted-foreground">
  {run.currentStep}/{run.totalSteps} // {progress}%
</div>
```

### Module Grid
```tsx
<div className="grid grid-cols-2 md:grid-cols-3 gap-3">
  {modules.map((mod) => {
    const completed = steps.filter(s => s.module === mod.key && s.status === "completed").length;
    return (
      <div key={mod.key} className="p-3 border border-border rounded-sm">
        <div className="flex justify-between mb-2">
          <span className="error-code">{mod.range}</span>
          <span className="error-code">{completed}/5</span>
        </div>
        <div className="text-xs font-mono mb-2">{mod.label}</div>
        <div className="h-0.5 bg-surface-3 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary"
            style={{ width: `${(completed / 5) * 100}%` }}
          />
        </div>
      </div>
    );
  })}
</div>
```

### Step Nodes
```tsx
<div className="flex flex-wrap gap-1.5">
  {steps.map((step) => (
    <div
      key={step.stepNumber}
      className={cn(
        "w-6 h-6 flex items-center justify-center border text-xs font-mono",
        step.status === "completed" && "border-green-500 text-green-400",
        step.status === "running" && "border-primary text-primary animate-pulse",
        step.status === "failed" && "border-destructive text-destructive",
        step.status === "pending" && "border-border text-muted-foreground"
      )}
    >
      {step.stepNumber}
    </div>
  ))}
</div>
```

### Status Badge
```tsx
<div className={cn(
  "status-badge px-2 py-1 text-xs font-mono border rounded-sm",
  run.status === "running" && "bg-primary/10 text-primary border-primary/30",
  run.status === "completed" && "bg-green-500/10 text-green-400 border-green-500/30",
  run.status === "failed" && "bg-destructive/10 text-destructive border-destructive/30"
)}>
  {run.status.toUpperCase()}
</div>
```

## Layout Patterns

### Single-Column Layout (Mobile)
```
┌─────────────────────┐
│  Header             │
├─────────────────────┤
│  Command Input      │
├─────────────────────┤
│  Progress Bar       │
├─────────────────────┤
│  Module Grid        │
├─────────────────────┤
│  Step Nodes         │
├─────────────────────┤
│  Recent Runs        │
└─────────────────────┘
```

### Two-Column Layout (Desktop)
```
┌──────────────────────────────────────────┐
│  Header                                  │
├──────────────────┬───────────────────────┤
│  Sidebar Nav     │  Main Content         │
│                  │  ├─ Command Input     │
│  - Dashboard     │  ├─ Progress Bar      │
│  - Recon Agent   │  ├─ Module Grid       │
│  - Strategist    │  ├─ Step Nodes        │
│  - Foundry       │  └─ Recent Runs       │
│  - Traffic       │                       │
│  - Assets        │                       │
└──────────────────┴───────────────────────┘
```

### Three-Column Layout (Detail View)
```
┌──────────────────────────────────────────────────────┐
│  Header                                              │
├──────────────┬──────────────┬────────────────────────┤
│  Modules     │  Steps       │  Step Output           │
│              │              │                        │
│  - Module 1  │  1 ✓         │  [Step 5 Output]       │
│  - Module 2  │  2 ✓         │  Detailed content      │
│  - Module 3  │  3 ⏳        │  with markdown         │
│              │  4           │  rendering             │
│              │  5           │                        │
└──────────────┴──────────────┴────────────────────────┘
```

## Animation Patterns

### Pulse Animation (Running State)
```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
```

### Progress Bar Animation
```css
.progress-bar {
  transition: width 500ms ease-out;
}
```

### Fade-In Animation (New Elements)
```css
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fade-up {
  animation: fadeIn 300ms ease-out;
}
```

## Color Scheme

### Light Theme
- **Background**: `#ffffff`
- **Surface**: `#f5f5f5`
- **Border**: `#e0e0e0`
- **Text**: `#1a1a1a`
- **Primary**: `#0066cc` (blue)
- **Success**: `#00aa00` (green)
- **Error**: `#cc0000` (red)

### Dark Theme (Retro-Futuristic)
- **Background**: `#0a0a0a` (deep black)
- **Surface**: `#1a1a1a`
- **Border**: `#333333`
- **Text**: `#ffffff`
- **Primary**: `#00ffff` (neon cyan)
- **Secondary**: `#ff00ff` (neon magenta)
- **Success**: `#00ff00` (neon green)
- **Error**: `#ff0000` (neon red)

## Responsive Breakpoints

### Mobile (< 640px)
- Single column layout
- Full-width inputs and buttons
- Smaller module grid (1-2 columns)
- Compact step nodes (smaller circles)

### Tablet (640px - 1024px)
- Two column layout (sidebar + content)
- Module grid: 2-3 columns
- Larger step nodes

### Desktop (> 1024px)
- Three column layout (sidebar + steps + detail)
- Module grid: 3-4 columns
- Full-size step nodes with hover effects

## Accessibility

### Keyboard Navigation
- Tab through all interactive elements
- Enter/Space to activate buttons
- Arrow keys to navigate step nodes (optional)

### Color Contrast
- Ensure 4.5:1 contrast ratio for text
- Don't rely on color alone for status (use icons + text)
- Provide alt text for icons

### Screen Readers
- Use semantic HTML (`<button>`, `<input>`, etc.)
- Add `aria-label` to icon-only buttons
- Announce status changes via `aria-live` regions

## Dark Mode Implementation

### CSS Variables Approach
```css
:root {
  --bg-primary: #ffffff;
  --bg-secondary: #f5f5f5;
  --text-primary: #1a1a1a;
  --color-primary: #0066cc;
}

.dark {
  --bg-primary: #0a0a0a;
  --bg-secondary: #1a1a1a;
  --text-primary: #ffffff;
  --color-primary: #00ffff;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-primary);
}
```

### Tailwind Dark Mode
```tsx
<div className="bg-white dark:bg-black text-black dark:text-white">
  {/* Content */}
</div>
```

## Performance Optimization

### Virtualization
For pipelines with 100+ steps, use virtualization to render only visible nodes:
```tsx
import { FixedSizeList } from "react-window";

<FixedSizeList
  height={600}
  itemCount={steps.length}
  itemSize={35}
  width="100%"
>
  {({ index, style }) => (
    <div style={style}>
      <StepNode step={steps[index]} />
    </div>
  )}
</FixedSizeList>
```

### Memoization
Memoize expensive components:
```tsx
const ModuleGrid = React.memo(({ modules, steps }) => {
  return (
    <div className="grid gap-3">
      {modules.map(mod => <ModuleCard key={mod.key} {...mod} />)}
    </div>
  );
});
```

### Lazy Loading
Load detailed views on demand:
```tsx
const StepDetail = React.lazy(() => import("./StepDetail"));

<Suspense fallback={<Skeleton />}>
  <StepDetail stepId={selectedStepId} />
</Suspense>
```
