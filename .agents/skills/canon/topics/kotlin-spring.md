# Kotlin and Spring

Applies to repos with a Kotlin Spring backend.

## Rules

- Gradle with the Kotlin DSL. Nx reads its tasks through the `@nx/gradle` plugin.
- Gradle itself runs on the toolchain's Java version, pinned with `./gradlew updateDaemonJvm --jvm-version=<n>`. Otherwise it runs on whatever Java is on the PATH.
- `gradle.properties` sets `org.gradle.configuration-cache=true`, so repeated builds skip the configuration phase.
- Spring Modulith implements the `modular-monolith`. `ApplicationModules.verify()` checks the module boundaries in CI.
- The backend publishes an OpenAPI spec (springdoc-openapi) as the source of truth from `api`. Clients generate their typed client from it.

## Findings

- `@nx/gradle` names projects by their Gradle path (`:apps:api`). Include the Gradle project under a short name (`include("api")` with `projectDir` set), and give it a `project.json` with `name` and tags, like any other Nx project.
- The VS Code Kotlin and Java extensions compile into `bin/` next to `src/`, and `git add -A` picks it up. `.gitignore` lists `bin/`.
- VS Code uses Kotlin by JetBrains (`jetbrains.kotlin-server`) and Gradle for Java. Java and Kotlin by IntelliJ IDEA needs a paid subscription and overlaps with Red Hat's Java extension, which a Kotlin-only backend doesn't need. `.vscode/extensions.json` lists the recommended and unwanted extensions.
