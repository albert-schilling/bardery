# Kotlin and Spring

Applies to repos with a Kotlin Spring backend.

## Rules

- Gradle with the Kotlin DSL. Nx reads its tasks through the `@nx/gradle` plugin.
- Spring Modulith implements the `modular-monolith`. `ApplicationModules.verify()` checks the module boundaries in CI.
- The backend publishes an OpenAPI spec (springdoc-openapi) as the source of truth from `api`. Clients generate their typed client from it.
