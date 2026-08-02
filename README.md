<div align="center">

# 🏭 AI Pipeline Builder

### **A Claude Code Skill for building long autonomous LLM pipelines that you can actually watch run.**

![skill](https://img.shields.io/badge/Claude%20Code-Skill-8A63D2)
![typescript](https://img.shields.io/badge/templates-TypeScript-3178C6?logo=typescript&logoColor=white)
![scope](https://img.shields.io/badge/target-30%2B%20step%20pipelines-4d8dff)
![license](https://img.shields.io/badge/license-MIT-blueviolet)

*A one-step LLM call is a function. A thirty-step LLM pipeline is a distributed
system that happens to be made of prose — and it will fail at step 19, at 2am,
with no indication of which step or why, unless you build for that on day one.*

</div>

---

## 📦 What this is

This is **a skill, not an application.** It is instruction and scaffolding that
teaches Claude Code how to build a particular kind of system: multi-step
autonomous pipelines where an LLM does real work at each stage, a database
records every step, and a dashboard shows progress while it happens rather than
after it finishes.

Drop it into `.claude/skills/`, and Claude picks it up when the work matches.

```
ai-pipeline-builder/
├── SKILL.md                              ← when to use it, and the build recipe
├── references/
│   ├── pipeline_architecture.md          ← step defs, execution, persistence, errors
│   └── ui_patterns.md                    ← command-center dashboard patterns
└── templates/
    ├── schema_template.ts                ← run + step-output persistence model
    ├── router_template.ts                ← execution endpoints and progress streaming
    └── DashboardComponent_template.tsx   ← live progress UI
```

---

## 🎯 What it is for — and what it is not

**Reach for it when you are building:**

- Autonomous pipelines of many sequential steps with an LLM in the loop at each one
- Command-center dashboards that visualise progress live
- Asset generation that fans one seed input out into many artifacts
- Run history where each step's output is inspectable after the fact
- Stakeholder notification on completion or hard failure

**Do not reach for it when:**

- You need a single LLM call. Call the model. This is scaffolding you would spend more time wiring than using.
- You are batch processing and nobody is watching. The entire premise here is real-time feedback; without a viewer, it is overhead.
- Your pipeline has fewer than about five steps. The bookkeeping does not pay for itself yet.

That last section is the one worth reading twice. Most pipeline frameworks are
enthusiastic about where they apply and silent about where they don't, which is
how you end up with 400 lines of orchestration around one `chat.completions`
call.

---

## 🧠 The idea underneath

Three commitments, and everything in the templates follows from them:

**1 · Steps are data, not code paths.** A pipeline is a declared list of step
definitions — number, name, module, description. Because the list is data, the
dashboard can render the whole plan before execution starts, and a run that dies
at step 19 can say *step 19 of 30, "Competitor Analysis"* rather than
*something went wrong*.

**2 · Every step's output is persisted as it completes.** Not at the end. A
thirty-step run that fails at twenty-eight should leave you twenty-seven usable
outputs and one clear error, not an exception and an empty table.

**3 · Progress is a first-class surface.** If a process runs for several minutes,
"is it working or is it hung?" is the only question anyone actually has. The UI
answers it continuously.

---

## 🚀 Using it

```bash
# make the skill available to Claude Code
mkdir -p .claude/skills
cp -r ai-pipeline-builder .claude/skills/
```

Then describe the pipeline you want. Claude reads `SKILL.md`, follows the
architecture in `references/`, and adapts the files in `templates/` to your
schema and stack rather than pasting them verbatim.

Start by reading [`SKILL.md`](SKILL.md) — it carries the quick-start and the
step-definition format.

---

## 📄 License

Released under the **MIT License**. See [LICENSE](LICENSE).
