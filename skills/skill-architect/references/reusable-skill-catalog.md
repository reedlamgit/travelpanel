# Reusable Skill Catalog

These are generalized skill archetypes that are often worth extracting from project work into reusable skills.

## Delivery Skills

- `project-implementer`: follows a phase plan and keeps work aligned with project gates
- `api-implementer`: builds or modifies stable API surfaces and contracts
- `frontend-integrator`: connects UI state, API data, and interaction flows
- `data-importer`: handles parsing, normalization, validation, and seeding
- `release-hardener`: focuses on tests, linting, QA, and deployment readiness

## Governance Skills

- `architecture-reviewer`: reviews designs, plans, and major implementation choices
- `security-reviewer`: checks auth, abuse risk, secret handling, and boundary controls
- `policy-wrapper`: loads organization standards and applies them to a task

## Artifact Skills

- `spec-generator`: generates technical specs, plans, and contract drafts
- `migration-generator`: scaffolds schema or config migrations
- `prompt-scaffolder`: turns repeated prompts into structured reusable artifacts

## Coordination Skills

- `phase-gatekeeper`: enforces prerequisites before execution continues
- `pipeline-coordinator`: breaks work into ordered stages with checkpoints
- `handoff-preparer`: packages work products for the next agent or stage

## When to Extract a New Skill

Extract a new skill when:
- the same instructions are repeated across tasks
- failures recur in the same place
- a workflow depends on specific local files, schemas, or policies
- a review rubric should be applied consistently
- the work benefits from progressive disclosure through references or scripts

Do not extract a new skill when:
- the task is one-off
- the behavior is already covered by an existing skill
- the instructions are generic enough to live in normal task prompts
