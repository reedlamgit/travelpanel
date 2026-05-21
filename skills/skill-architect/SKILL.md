---
name: skill-architect
description: Use this meta skill when creating, revising, auditing, or generalizing agent skills. It helps design high-quality, composable, token-efficient, and reliable SKILL.md-based skills using the five core patterns: Tool Wrapper, Generator, Reviewer, Inversion, and Pipeline.
---

# Skill Architect

This is a meta skill for designing other skills.

Use it when the user wants to:
- create a new skill
- revise an existing skill
- convert a repeated prompt into a reusable skill
- generalize project-specific know-how into a reusable skill
- add gating, validation, or references to a skill
- choose between skill patterns or combine multiple patterns

## Core Principle

Design the smallest skill that reliably changes behavior.

Skills should be:
- easy to trigger
- cheap to load
- explicit about when to stop, when to ask, and when to validate
- composable with other skills
- grounded in resources, scripts, or checklists when free-form prompting is too fragile

## Pattern Vocabulary

Load `references/patterns.md` when choosing or combining patterns.

Use these five patterns intentionally:
- Tool Wrapper: the skill mainly tells the agent which resource, tool, or capability to load and how to use it safely
- Generator: the skill produces a structured artifact or template-driven output
- Reviewer: the skill evaluates an artifact and returns findings, risks, or acceptance decisions
- Inversion: the skill prevents premature execution by gating later work on earlier decisions
- Pipeline: the skill decomposes a task into ordered stages with explicit handoffs

## First Pass

Before drafting a skill:
1. Identify the user outcome
2. Identify the repeated workflow or decision pattern
3. Identify the minimum reliable trigger description
4. Decide whether the skill is project-specific, domain-specific, or reusable across repositories
5. Choose one primary pattern and up to two secondary patterns

If the task is simple and does not need reuse, do not force a skill.

## Gating

Do not draft the final skill until all five gates pass.

### Gate 1: Trigger Gate
Confirm what should cause the skill to activate.

The `name` and `description` must clearly answer:
- what the skill does
- when it should be used
- what kinds of requests should trigger it

If the trigger is vague, the skill will either never fire or fire too often.

### Gate 2: Scope Gate
Decide the boundary of the skill.

The skill should own one coherent job:
- one workflow
- one artifact family
- one review mode
- one domain capability

Split the skill if it is trying to teach too many unrelated behaviors.

### Gate 3: Resource Gate
Decide what belongs in:
- `SKILL.md`
- `references/`
- `scripts/`
- `assets/`

Rules:
- Keep `SKILL.md` procedural and compact
- Put long reference material in `references/`
- Put deterministic logic in `scripts/`
- Put output templates or static assets in `assets/`
- Do not create extra documentation files that are not directly useful to the agent

### Gate 4: Reliability Gate
Decide how the skill avoids brittle behavior.

Use one or more of:
- explicit checklists
- required output sections
- stop conditions
- validator scripts
- staged confirmation points
- reviewer pass before finalization

If a failure mode is predictable, encode a guardrail for it.

### Gate 5: Composability Gate
Confirm the skill can coexist with other skills.

The skill should:
- not assume it is the only active skill
- avoid global claims about all projects
- state what it owns and what it does not own
- avoid duplicating large bodies of general knowledge that belong elsewhere

## Pattern Selection Rules

### Tool Wrapper
Use when the main value is telling the agent:
- which files to load
- which toolchain to use
- which schemas or policies to consult

Design notes:
- keep the wrapper short
- point to concrete resources
- specify when to read each resource
- do not duplicate the resource contents inside `SKILL.md`

### Generator
Use when the output must match a stable structure, such as:
- a spec
- a migration plan
- a prompt template
- a policy draft
- a skill scaffold

Design notes:
- define required output sections
- define quality bars and forbidden omissions
- include one concise example only if it improves reliability

### Reviewer
Use when the skill should inspect an artifact and return:
- bugs
- risks
- missing constraints
- violations of a standard
- approval or rejection guidance

Design notes:
- put findings first
- prefer severity ordering
- make acceptance criteria explicit
- separate observations from recommendations

### Inversion
Use when later steps are expensive or dangerous unless earlier decisions are locked first.

Design notes:
- state what must be true before proceeding
- explicitly forbid execution before prerequisite decisions
- require unresolved assumptions to be surfaced
- convert hidden dependencies into visible gates

### Pipeline
Use when the work has stable stage order and distinct outputs.

Design notes:
- define stage input and output
- define handoff criteria
- define what blocks the next stage
- keep stages independently reviewable

Important:
Pipeline skills are weaker if they rely only on natural-language obedience. If the environment supports it, strengthen pipelines with scripts, validators, or explicit state tracking.

## Authoring Workflow

When creating a new skill, produce the following in order:

1. Skill intent
2. Trigger description
3. Primary and secondary patterns
4. Folder layout
5. `SKILL.md`
6. Reference file recommendations
7. Optional scripts or assets
8. Validation checklist

## Standard Output Contract

When the user asks for a new skill, default to returning:
- a complete `SKILL.md`
- the proposed folder tree
- any recommended `references/` files
- any recommended `scripts/` only if they improve reliability materially

If the user wants implementation, create the files directly.

## Preferred SKILL.md Structure

Use this structure unless the task strongly suggests a different layout:

1. YAML frontmatter
2. Title
3. What the skill is for
4. When to use it
5. First actions
6. Workflow or pattern-specific instructions
7. Gating or stop conditions
8. Output expectations
9. Reference-loading instructions

## Quality Checklist

Before finalizing a skill, verify:
- the frontmatter is triggerable and precise
- the body is concise relative to the task
- resources are split out instead of duplicated
- the skill has at least one explicit failure-prevention mechanism
- the skill is reusable at the intended level
- the skill does not pretend to enforce what it cannot actually enforce

Load `references/reusable-skill-catalog.md` when the user wants future-facing generalization.
Load `references/source-notes.md` when provenance or pattern interpretation matters.

## Anti-Patterns

Avoid these mistakes:
- giant `SKILL.md` files that duplicate whole manuals
- vague descriptions like "helps with coding"
- forcing a pipeline for work that is naturally iterative
- using Generator when the real need is a Reviewer
- adding references no one will ever load
- claiming hard enforcement when the mechanism is only prompt text
- mixing project policy, personal preference, and domain instructions into one skill

## If Updating an Existing Skill

- preserve the stable trigger unless the skill's intent has changed
- improve compactness before adding more prose
- move variant-specific details into `references/`
- add scripts only when repetition or fragility justifies them
- note migrations in behavior that could affect existing users
