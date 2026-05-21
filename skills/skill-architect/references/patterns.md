# Five Core Skill Patterns

This file summarizes the five core patterns used by the Skill Architect meta skill.

## 1. Tool Wrapper

Use when the skill's job is mainly to route the agent to the right tools, files, references, or schemas.

Best for:
- policy loaders
- schema-aware helpers
- environment-specific wrappers
- toolchain entry-point skills

Strengths:
- token efficient
- easy to compose
- low maintenance

Failure mode:
- bloated wrappers that duplicate the references they should only point to

## 2. Generator

Use when the skill should reliably produce a structured artifact.

Best for:
- plan generators
- prompt generators
- scaffolding skills
- report and spec templates

Strengths:
- consistent outputs
- easy to review

Failure mode:
- output looks polished but omits required sections because the template was underspecified

## 3. Reviewer

Use when the skill should inspect something and return findings rather than implementation.

Best for:
- code review
- architecture review
- prompt review
- policy review

Strengths:
- raises quality
- catches risk early

Failure mode:
- vague feedback without severity, evidence, or actionable next steps

## 4. Inversion

Use when the biggest risk is starting implementation before the right decisions are locked.

Best for:
- architecture-first projects
- schema-before-API work
- regulated or high-risk changes

Strengths:
- prevents premature execution
- surfaces hidden dependencies

Failure mode:
- prompt-only gates that look strict but are easy for the model to drift past over time

## 5. Pipeline

Use when work naturally proceeds through ordered stages with clear handoffs.

Best for:
- ingestion pipelines
- multi-stage document production
- design to implementation workflows

Strengths:
- predictable progress
- easier review at checkpoints

Failure mode:
- steps are declared but not validated, so the model can silently skip or blend them

## Combination Heuristics

- Tool Wrapper + Generator: good for template-driven work that also depends on reference files
- Generator + Reviewer: good when outputs need a built-in self-check
- Inversion + Pipeline: good for phased implementation with hard prerequisites
- Tool Wrapper + Reviewer: good for standards-based audits

## Reliability Guidance

Prefer patterns in this order when reliability matters:
1. Tool Wrapper
2. Reviewer
3. Generator with checklist
4. Inversion with explicit gates
5. Pipeline with explicit stage validation

If a pattern depends heavily on prompt obedience alone, strengthen it with scripts, tests, structured output, or explicit checkpoints.
