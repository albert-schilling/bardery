# Modular monolith

Applies to repos whose ADRs choose a modular monolith: one deployable, split into modules.

## Rules

- **Slices, then layers.** Each module is one top-level package for one part of the domain. Inside it, the usual layers: web (controllers), services, repositories.
- **Public API.** Only types in a module's root package are public: the interfaces and data types other modules call. Everything in sub-packages is internal, and a check in CI enforces it.
- **Own tables.** A module only reads and writes its own tables, with no foreign keys or joins between modules' tables. A deliberate exception needs an ADR.
- HTTP endpoints live in the module that owns the use case.
