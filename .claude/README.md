# Tamdoma Framework

Tamdoma is a skill-first orchestration framework for Claude Code.
Use this page as the framework documentation index.
Start with the overview, then jump to the section that matches what you need.

## Getting Started

- [Framework Overview](docs/framework-overview.md) - Bird's-eye explainer of how the framework works end to end.
- [Getting Started](docs/getting-started.md) - Setup and first-run guide for new framework users.
- [Key Concepts](docs/concepts.md) - Core terms and mental models used across the framework.

## Architecture

- [Architecture](docs/architecture.md) - Folder structure, ownership boundaries, and system layout.
- [System Diagrams](docs/system-diagrams.md) - Visual map of the main framework flows and components.
- [Semantic Routing](docs/semantic-routing.md) - How skills are discovered and selected.
- [Validation](docs/validation.md) - The hook and enforcement layers that guard quality.

## Building

- [Creating Components](docs/creating-components.md) - How to add or extend framework components.
- [Input Manifests](docs/input-manifests.md) - Declarative input contracts for skills.
- [Naming Convention](docs/naming-convention.md) - Naming rules for skills and related framework surfaces.

## Lifecycle

- [Phase Lifecycle](docs/phase-lifecycle.md) - Runtime phase shapes: revision, reset, decomposition, parallel execution.

## Operations

- [Commands](docs/commands.md) - Reference for the framework's `/admin-*` commands.
- [Batched Delivery](docs/batched-delivery.md) - Fallback pattern for oversized single deliverables.
- [Troubleshooting](docs/troubleshooting.md) - Common issues, checks, and recovery guidance.

## Domain-Specific

- [Analytics Tracking](docs/analytics-tracking.md) - GTM and GA4 automation patterns and contracts.
- [Browser Packs](docs/browser-packs.md) - Blueprint-addressable browser workflows built on the `browser-core` checkout adapter.

## Reference

- [Framework Reference Index](../docs/reference-index.md) - LLM and operator lookup map for framework files, purposes, and related docs.

## Related References

- [External Integrations Overview](../integrations/docs/README.md) - Bridge model for framework-owned app integrations.
- [App API Contract](../integrations/docs/app-api-contract.md) - Contract that integration-side apps need to satisfy.
