---
name: roadmap-update-discipline
description: Use this skill when making a meaningful bug fix, enhancement, refactor, deployment-impacting change, or other major implementation update in this repository. It ensures the agent updates the /roadmap folder with a dated record of what changed, what was finished, and what is still unfinished.
---

# Roadmap Update Discipline

This skill keeps `/roadmap` current so future agents and developers can quickly understand:

- what was changed
- why it was changed
- what is complete
- what is still pending
- which deployments matter

## When To Use

Use this skill whenever work includes any of the following:

- a bug fix
- a feature enhancement
- a UI or UX change
- a backend behavior change
- a schema or API contract change
- a production deployment tied to a meaningful change
- a multi-file refactor with user-visible or system-level impact

Do not use this skill for tiny cosmetic edits or purely mechanical changes unless the user asks for tracking.

## First Check

Before editing the roadmap:

1. Check `/roadmap/README.md`
2. Look for an existing same-day record that matches the same workstream
3. If the current task belongs to that same workstream, update the existing file
4. Otherwise create a new file

## File Naming

Use this format:

```text
yyyymmdd-title.md
```

Examples:

```text
20260415-mobile-layout-fix.md
20260415-admin-category-sync.md
20260416-ios-youtube-playback.md
```

Use lowercase letters and hyphens in the title.

## Required Sections

Each roadmap record should include:

```md
# Title

## Summary
## Problem
## Changes
## Finished
## Unfinished
## Deployment
```

## Content Rules

### Summary

State the high-level work in 1 to 3 sentences.

### Problem

Describe the user-facing bug, engineering issue, or reason for the enhancement.

### Changes

List the important code or behavior changes.
Mention the main files or components touched when useful.

### Finished

List what is done now.

### Unfinished

List follow-up work, unresolved risks, or verification still needed.
If nothing is pending, say so explicitly.

### Deployment

Include deployment status when relevant:

- not deployed
- deployed locally only
- deployed to production
- deployed revision or image tag if available

## Update Rules

- Prefer updating an existing same-day roadmap file for the same workstream instead of creating duplicates
- Keep entries concise and factual
- Do not turn roadmap files into long changelogs
- Record the actual outcome, not the intended plan
- If production was updated, note the deployed revision or image tag

## Stop Condition

Do not consider the task fully complete until one of these is true:

- the relevant roadmap record was created
- the relevant roadmap record was updated
- the user explicitly asked not to track the change

## Output Expectations

When using this skill:

- make the code or config change first
- then update `/roadmap`
- mention in the final response which roadmap file was created or updated
