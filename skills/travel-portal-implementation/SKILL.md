---
name: travel-portal-implementation
description: Use this skill when implementing or extending a data-backed web application in this repository, especially when work spans import pipelines, backend schema and APIs, frontend integration, phased delivery, testing, and deployment readiness.
---

# Data-Backed Web App Implementation

This skill guides phased implementation work for a data-backed web application with a separate backend, frontend, schema layer, and ingestion or admin surface.

Use it when the task involves building or modifying:
- an import, seed, or ingestion flow
- the database schema or migrations
- backend services or API handlers
- the frontend application or admin surface
- API contracts between backend and frontend
- project test coverage
- deployment or environment setup

## Goals

- Follow the repository's active phased plan or implementation spec
- Keep the implementation aligned with real project inputs and constraints
- Preserve a clear separation between discovery, ingestion, API, UI, and deployment work
- Favor reliable, reviewable changes over speculative scaffolding

## First Load

At the start of work:
1. Read the active implementation plan, roadmap entry, or task-specific spec
2. Inspect repository state with a fast file listing
3. Load only the project references needed for the active phase or subsystem

Load additional project files only when relevant:
- `references/project-context.md` for implementation rules and checkpoints
- the active source dataset or seed file when validating schema, counts, or field quality
- UI references, mocks, or design exports when translating a visual direction into the frontend
- backend or frontend contract docs when stabilizing API behavior

## Working Rules

- Treat the current repository plan as the source of truth for phase order unless the user explicitly changes scope.
- Preserve source fidelity when the project requires both raw values and normalized values.
- Keep import or seed behavior repeatable and auditable.
- Stabilize data contracts before tightly coupling frontend rendering to them.
- Prefer the simplest state-management pattern that fits the current phase.
- Do not add export, synchronization, or workflow complexity unless the user explicitly asks for it.
- When media or derived assets exist, preserve the established storage and delivery contract instead of inventing a parallel path.
- When adding logging, do it from the start on critical paths rather than as cleanup.

## Phase Workflow

### Phase 1: Discovery and Data Modeling
- Confirm source inputs, field quality, existing contracts, and current constraints
- Lock schema decisions before API or UI implementation
- Define normalization, taxonomy, or mapping rules before building filters or ingestion behavior

### Phase 2: Backend Foundation
- Scaffold the backend
- Configure database access and migrations
- Add health check, startup path, and basic observability hooks

### Phase 3: Import and Seeding
- Build a parser with validation
- Extract or derive required IDs and normalized fields
- Apply validation and normalization rules during import

### Phase 4: API Implementation
- Ship paginated list and detail endpoints
- Add metadata endpoints needed for filters, admin tools, or client rendering
- Stabilize request and response schemas before frontend integration

### Phase 5: Frontend Foundation
- Build app shell and reusable UI components
- Wire environment-aware API access

### Phase 6: Listing Experience
- Connect search, filters, pagination or infinite loading, media, and result cards
- Prefer responsive media delivery over a single oversized image URL when the project serves image variants
- Include loading, empty, and error states

### Phase 7: Quality and Hardening
- Add automated coverage for importer, API behavior, and UI interactions
- Validate edge cases, logging quality, and accessibility basics

### Phase 8: DevOps and Deployment
- Add Docker-based local workflow
- Prepare deployment config and environment documentation

## Gating

Do not skip these gates:

### Gate A: Schema Gate
Do not build API handlers or frontend filters until schema and normalization decisions are explicit.

### Gate B: Import Gate
Do not seed production-like data until the importer validates rows, handles source quirks safely, and extracts or derives required identifiers.

### Gate C: Contract Gate
Do not tightly bind frontend components to backend data until the API payload shape is stable and documented.

### Gate D: UX Gate
Do not treat a major UI surface as complete without loading, empty, error, and mobile states when relevant.

### Gate E: Release Gate
Do not call the phase done without input verification, endpoint verification, and a documented local run path.

## Output Expectations

When completing work with this skill:
- explain which phase the change belongs to
- mention any phase gates that were satisfied or deliberately deferred
- call out any assumptions about source data, schemas, or API contracts
- keep the change incremental and reviewable

## If Scope Is Ambiguous

If the user asks for broad implementation, pick the earliest incomplete phase and proceed in order.
If the user asks for a later phase while earlier gates are unresolved, highlight the dependency and either:
- resolve it first, or
- explicitly document the risk before continuing
