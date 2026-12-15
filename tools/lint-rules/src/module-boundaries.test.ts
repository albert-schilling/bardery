import { execFile } from "node:child_process";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  type DepConstraint,
  type Project,
  checkImport,
  findProjects,
  projectOfFile,
  projectOfSpecifier,
  readJsonc,
} from "./module-boundaries.ts";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const oxlint = join(repoRoot, "node_modules/.bin/oxlint");

/** The constraints the repo's .oxlintrc.json gives the rule, so the tests check the real setup. */
function repoConstraints(): DepConstraint[] {
  const config = readJsonc(join(repoRoot, ".oxlintrc.json")) as {
    rules: Record<string, [string, { depConstraints: DepConstraint[] }] | undefined>;
  };
  const rule = config.rules["bardery/module-boundaries"];
  if (rule === undefined) throw new Error("bardery/module-boundaries is not configured");
  return rule[1].depConstraints;
}

function project(name: string, tags: string[]): Project {
  return { name, dir: `/repo/${name}`, packageName: `@x/${name}`, tags };
}

describe("checkImport, with the repo's constraints", () => {
  const constraints = repoConstraints();
  const web = project("web", ["type:app", "scope:web"]);
  const server = project("server", ["type:app", "scope:server"]);
  const schemas = project("schemas", ["type:lib", "scope:shared"]);
  const webOnly = project("web-only", ["type:lib", "scope:web"]);
  const harness = project("harness", ["type:tool", "scope:shared"]);

  it("lets apps and tools use a shared lib", () => {
    expect(checkImport(web, schemas, false, constraints)).toBeNull();
    expect(checkImport(server, schemas, false, constraints)).toBeNull();
    expect(checkImport(harness, schemas, false, constraints)).toBeNull();
  });

  it("lets a client use a lib of its own scope", () => {
    expect(checkImport(web, webOnly, false, constraints)).toBeNull();
  });

  it("lets a project import itself", () => {
    expect(checkImport(web, web, false, constraints)).toBeNull();
  });

  it("forbids importing an app at runtime, but allows its types", () => {
    expect(checkImport(web, server, false, constraints)).toEqual({ kind: "app", target: "server" });
    expect(checkImport(schemas, web, false, constraints)).toEqual({ kind: "app", target: "web" });
    expect(checkImport(web, server, true, constraints)).toBeNull();
  });

  it("forbids one client's lib in another client or in a shared lib", () => {
    expect(checkImport(server, webOnly, false, constraints)).toMatchObject({
      kind: "tags",
      sourceTag: "scope:server",
    });
    expect(checkImport(schemas, webOnly, false, constraints)).toMatchObject({
      kind: "tags",
      sourceTag: "scope:shared",
    });
  });

  it("applies the tags to type-only imports of a lib too", () => {
    expect(checkImport(server, webOnly, true, constraints)).toMatchObject({ kind: "tags" });
  });

  it("forbids a lib importing a tool", () => {
    expect(checkImport(schemas, harness, false, constraints)).toMatchObject({
      kind: "tags",
      sourceTag: "type:lib",
    });
  });
});

describe("finding the project of a file or an import", () => {
  const web = project("web", ["type:app"]);
  const nested = { ...project("nested", ["type:lib"]), dir: "/repo/web/nested" };

  it("finds the deepest project that holds a file", () => {
    expect(projectOfFile([web, nested], "/repo/web/src/a.ts")?.name).toBe("web");
    expect(projectOfFile([web, nested], "/repo/web/nested/src/a.ts")?.name).toBe("nested");
    expect(projectOfFile([web, nested], "/elsewhere/a.ts")).toBeUndefined();
  });

  it("finds a project by its package name and subpaths, not by a longer name", () => {
    expect(projectOfSpecifier([web], "@x/web")?.name).toBe("web");
    expect(projectOfSpecifier([web], "@x/web/router")?.name).toBe("web");
    expect(projectOfSpecifier([web], "@x/web-extra")).toBeUndefined();
    expect(projectOfSpecifier([web], "react")).toBeUndefined();
  });
});

describe("the rule in oxlint, in a temporary workspace", () => {
  let workspace: string;

  async function writeProject(dir: string, name: string, tags: string[]) {
    await mkdir(join(workspace, dir, "src"), { recursive: true });
    const projectJson = [
      "{",
      "  // A comment, as project.json allows.",
      `  "name": "${name}",`,
      `  "tags": ${JSON.stringify(tags)}`,
      "}",
    ].join("\n");
    await writeFile(join(workspace, dir, "project.json"), projectJson);
    await writeFile(join(workspace, dir, "package.json"), JSON.stringify({ name: `@x/${name}` }));
  }

  /** Lints `lines` as `file`; "ok", or oxlint's report. */
  async function lint(file: string, lines: string[]): Promise<string> {
    await writeFile(join(workspace, file), `${lines.join("\n")}\n`);
    try {
      await promisify(execFile)(oxlint, [file], { cwd: workspace });
      return "ok";
    } catch (error) {
      return String((error as { stdout: string }).stdout);
    }
  }

  beforeAll(async () => {
    // The real path: on macOS the temp folder sits behind the `/var` symlink.
    workspace = await realpath(await mkdtemp(join(tmpdir(), "module-boundaries-")));
    await writeFile(join(workspace, "nx.json"), "{}");
    const config = {
      jsPlugins: [join(repoRoot, "tools/lint-rules/src/module-boundaries.ts")],
      rules: { "bardery/module-boundaries": ["error", { depConstraints: repoConstraints() }] },
    };
    await writeFile(join(workspace, ".oxlintrc.json"), JSON.stringify(config));
    await writeProject("apps/web", "web", ["type:app", "scope:web"]);
    await writeProject("apps/server", "server", ["type:app", "scope:server"]);
    await writeProject("libs/shared/schemas", "schemas", ["type:lib", "scope:shared"]);
    await writeProject("libs/web-only", "web-only", ["type:lib", "scope:web"]);
  });

  afterAll(async () => {
    await rm(workspace, { recursive: true, force: true });
  });

  it("finds every project, one and two levels below the project folders", () => {
    const names = findProjects(workspace).map((p) => p.name);
    expect(names.sort()).toEqual(["schemas", "server", "web", "web-only"]);
  });

  it("lets the web app import the server's types, in every type-only form", async () => {
    const source = [
      'import type { AppRouter } from "@x/server/router";',
      'import { type AppRouter as Router } from "@x/server/router";',
      'export type { AppRouter as Exported } from "@x/server/router";',
      "export type Both = [AppRouter, Router];",
    ];
    expect(await lint("apps/web/src/types.ts", source)).toBe("ok");
  });

  it("lets the web app use a shared lib", async () => {
    const source = ['import { health } from "@x/schemas";', "export const h = health;"];
    expect(await lint("apps/web/src/shared.ts", source)).toBe("ok");
  });

  it("stops the web app importing a runtime value from the server", async () => {
    const source = ['import { appRouter } from "@x/server/router";', "export const r = appRouter;"];
    expect(await lint("apps/web/src/runtime.ts", source)).toContain(
      'Imports of the app "server" are forbidden',
    );
  });

  it("stops the server re-exporting a web-only lib", async () => {
    expect(await lint("apps/server/src/web.ts", ['export * from "@x/web-only";'])).toContain(
      'may only import projects tagged "scope:server" or "scope:shared"',
    );
  });

  it("stops a dynamic import of an app", async () => {
    const source = ['export const m = import("@x/web");'];
    expect(await lint("libs/shared/schemas/src/dynamic.ts", source)).toContain(
      'Imports of the app "web" are forbidden',
    );
  });
});
