# Data-Backed Web App Project Context

## Canonical Inputs

- The active implementation plan, roadmap note, or feature spec
- The current source dataset, import artifact, or seed input if ingestion is in scope
- The current UI reference, mock, or design export if frontend work is in scope

## Stable Product Decisions

- Identify the real backend stack and migration tool before changing schema
- Identify the real frontend stack and styling system before changing UI
- Confirm whether the project standard is REST, RPC, or another API contract style
- Preserve source fidelity when both raw and normalized values are required
- Prefer the current product simplifications already established in the repo over introducing new patterns casually

## Data Rules

- Keep raw values and normalized values separate when search, filtering, auditability, or admin workflows depend on both
- Derive secondary fields from canonical source fields instead of duplicating manual input when the rule is already established
- Preserve existing media-storage and variant-delivery contracts if the project uses generated or uploaded assets
- Treat imports or seed processes as repeatable unless the repo explicitly uses one-off migrations
- Validate dates, URLs, identifiers, and normalization rules at the backend boundary

## Review Checklist

- Does the implementation match the current phase?
- Does it rely on real project inputs and fields rather than invented ones?
- Does it preserve the API contract described in the plan?
- Does it avoid unnecessary global state or speculative complexity?
- Does it add logging and debugging support on critical paths from the start?
- Does it keep external-integration expectations realistic?
