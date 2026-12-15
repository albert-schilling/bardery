/**
 * `bardery/module-boundaries`: imports between workspace projects follow the projects' Nx tags.
 * It does what Nx's own module boundaries rule does, which can't load under oxlint with TypeScript 7
 * (see docs/conventions/nx-monorepo.md). Relative imports across projects are not its job:
 * `import/no-relative-parent-imports` forbids `../`.
 *
 * The file reads top-down: the decision for one import, how projects are found, the oxlint rule.
 *
 * @module
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** A workspace project, as the rule sees it: where it lives, its package name and its Nx tags. */
export type Project = { name: string; dir: string; packageName: string | null; tags: string[] };

/**
 * A project tagged `sourceTag` may only import projects that carry one of `onlyDependOnLibsWithTags`.
 * The names follow Nx's rule, so its docs apply.
 */
export type DepConstraint = { sourceTag: string; onlyDependOnLibsWithTags: string[] };

/** Why an import is not allowed. */
export type Violation =
  | { kind: "app"; target: string }
  | { kind: "tags"; target: string; sourceTag: string; allowed: string[] };

/**
 * Checks one import from `source` to `target`; null when it is allowed.
 *
 * An app is never imported at runtime, but its types may be: the server exports its tRPC router type
 * for the clients. Every other import must satisfy each constraint whose `sourceTag` the source
 * carries, type-only or not.
 */
export function checkImport(
  source: Project,
  target: Project,
  typeOnly: boolean,
  constraints: DepConstraint[],
): Violation | null {
  if (source === target) return null;
  if (target.tags.includes("type:app")) {
    return typeOnly ? null : { kind: "app", target: target.name };
  }
  for (const { sourceTag, onlyDependOnLibsWithTags: allowed } of constraints) {
    if (!source.tags.includes(sourceTag)) continue;
    if (!allowed.some((tag) => target.tags.includes(tag))) {
      return { kind: "tags", target: target.name, sourceTag, allowed };
    }
  }
  return null;
}

/** The message oxlint shows for a violation. */
export function messageFor(violation: Violation): string {
  if (violation.kind === "app") {
    return `Imports of the app "${violation.target}" are forbidden; use \`import type\` for its types.`;
  }
  const allowed = violation.allowed.map((tag) => `"${tag}"`).join(" or ");
  return `A project tagged "${violation.sourceTag}" may only import projects tagged ${allowed}, not "${violation.target}".`;
}

/** The folders that hold projects. Projects sit one or two levels below them (`libs/shared/schemas`). */
const PROJECT_FOLDERS = ["apps", "libs", "tools"];

/** Every project of the workspace at `root`: each folder with a `project.json`. */
export function findProjects(root: string): Project[] {
  const projects: Project[] = [];
  function visit(dir: string, levelsLeft: number) {
    if (existsSync(join(dir, "project.json"))) {
      projects.push(readProject(dir));
      return;
    }
    if (levelsLeft === 0) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name !== "node_modules") {
        visit(join(dir, entry.name), levelsLeft - 1);
      }
    }
  }
  for (const folder of PROJECT_FOLDERS) {
    if (existsSync(join(root, folder))) visit(join(root, folder), 2);
  }
  return projects;
}

function readProject(dir: string): Project {
  const config = readJsonc(join(dir, "project.json")) as { name: string; tags?: string[] };
  const packageFile = join(dir, "package.json");
  const packageName = existsSync(packageFile)
    ? ((readJsonc(packageFile) as { name?: string }).name ?? null)
    : null;
  return { name: config.name, dir, packageName, tags: config.tags ?? [] };
}

/**
 * Reads a JSON file that may hold `//` comments on lines of their own, as Nx's and oxlint's configs
 * do here. Comments after a value on the same line are not supported.
 */
export function readJsonc(file: string): unknown {
  return JSON.parse(readFileSync(file, "utf8").replaceAll(/^\s*\/\/.*$/gm, ""));
}

/** The project that holds `file`, the deepest one if projects nest. */
export function projectOfFile(projects: Project[], file: string): Project | undefined {
  return projects
    .filter((project) => !relative(project.dir, file).startsWith(".."))
    .sort((a, b) => b.dir.length - a.dir.length)[0];
}

/** The project an import specifier names by its package name; undefined for npm packages and paths. */
export function projectOfSpecifier(projects: Project[], specifier: string): Project | undefined {
  return projects.find(
    ({ packageName }) =>
      packageName !== null &&
      (specifier === packageName || specifier.startsWith(`${packageName}/`)),
  );
}

/** The workspace root: the nearest folder above `file` with an `nx.json`. */
function findRoot(file: string): string | null {
  let dir = dirname(file);
  while (!existsSync(join(dir, "nx.json"))) {
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
  return dir;
}

/**
 * The projects of each workspace root, read once per linter process. An editor's language server
 * sees a new project only after it restarts.
 */
const projectsByRoot = new Map<string, Project[]>();

function projectsOf(root: string): Project[] {
  let projects = projectsByRoot.get(root);
  if (projects === undefined) {
    projects = findProjects(root);
    projectsByRoot.set(root, projects);
  }
  return projects;
}

/** The parts of oxlint's rule context and import nodes that the rule reads. */
type Context = {
  filename: string;
  options: unknown[];
  report: (descriptor: { node: unknown; message: string }) => void;
};
type ModuleNode = {
  source: { value: unknown } | null;
  importKind?: string;
  exportKind?: string;
  specifiers?: { importKind?: string; exportKind?: string }[];
};

/** True when nothing the node imports or re-exports exists at runtime. */
function isTypeOnly(node: ModuleNode): boolean {
  if (node.importKind === "type" || node.exportKind === "type") return true;
  const specifiers = node.specifiers ?? [];
  return (
    specifiers.length > 0 &&
    specifiers.every((s) => s.importKind === "type" || s.exportKind === "type")
  );
}

/** The options schema, so oxlint checks the config. */
const OPTIONS_SCHEMA = [
  {
    type: "object",
    properties: {
      depConstraints: {
        type: "array",
        items: {
          type: "object",
          properties: {
            sourceTag: { type: "string" },
            onlyDependOnLibsWithTags: { type: "array", items: { type: "string" } },
          },
          required: ["sourceTag", "onlyDependOnLibsWithTags"],
          additionalProperties: false,
        },
      },
    },
    additionalProperties: false,
  },
];

const moduleBoundaries = {
  meta: { type: "problem", schema: OPTIONS_SCHEMA },
  create(context: Context) {
    const file = resolve(context.filename);
    const root = findRoot(file);
    if (root === null) return {};
    const projects = projectsOf(root);
    const fileProject = projectOfFile(projects, file);
    if (fileProject === undefined) return {};
    const source: Project = fileProject;
    const { depConstraints = [] } = (context.options[0] ?? {}) as {
      depConstraints?: DepConstraint[];
    };

    function check(node: ModuleNode, typeOnly: boolean) {
      const specifier = node.source?.value;
      if (typeof specifier !== "string") return;
      const target = projectOfSpecifier(projects, specifier);
      if (target === undefined) return;
      const violation = checkImport(source, target, typeOnly, depConstraints);
      if (violation !== null) context.report({ node, message: messageFor(violation) });
    }

    return {
      ImportDeclaration: (node: ModuleNode) => check(node, isTypeOnly(node)),
      ExportNamedDeclaration: (node: ModuleNode) => check(node, isTypeOnly(node)),
      ExportAllDeclaration: (node: ModuleNode) => check(node, isTypeOnly(node)),
      // `import("…")` always loads the module at runtime.
      ImportExpression: (node: ModuleNode) => check(node, false),
    };
  },
};

/** The oxlint JS plugin, loaded through `jsPlugins` in `.oxlintrc.json`. */
export default {
  meta: { name: "bardery" },
  rules: { "module-boundaries": moduleBoundaries },
};
