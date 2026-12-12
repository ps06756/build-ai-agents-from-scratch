/**
 * A static checker for TypeScript code, exposed as a tool.
 *
 * The reflection agent uses it to validate the code it generates
 * WITHOUT running it: generated code is never executed, and this
 * module never uses `eval` or `new Function`.
 *
 * The check has two parts:
 *
 *   1. The TypeScript compiler parses and type-checks the code in strict
 *      mode. The files live in a virtual, in-memory file system.
 *   2. A few simple text checks look for common style issues.
 *
 * This module only exports the checker. 01-code-checker.ts runs it on
 * some sample snippets; reflection-agent.ts calls it from the reflector.
 */
import { tool } from "@langchain/core/tools";
import { createVirtualFileSystem } from "typescript/unstable/fs";
import { API, type Diagnostic } from "typescript/unstable/sync";
import { z } from "zod";

const PROJECT_DIR = "/check";
const CONFIG_FILE = `${PROJECT_DIR}/tsconfig.json`;
const SOURCE_FILE = `${PROJECT_DIR}/solution.ts`;

/** Maximum number of compiler errors to report, to keep the feedback short. */
const MAX_COMPILER_ERRORS = 10;

const compilerOptions = {
  strict: true,
  noEmit: true,
  target: "ES2023",
  module: "ESNext",
  // Treat the file as a module, so its names don't clash with global ones.
  moduleDetection: "force",
  // DOM provides `console`, which generated code often uses.
  lib: ["ES2023", "DOM"],
};

/** Convert a character offset into a 1-based line number. */
function lineOf(code: string, position: number): number {
  return code.slice(0, position).split("\n").length;
}

function formatDiagnostic(code: string, diagnostic: Diagnostic): string {
  return `line ${lineOf(code, diagnostic.pos)}: TS${diagnostic.code} ${diagnostic.text}`;
}

/**
 * Parse and type-check the code with the TypeScript compiler.
 *
 * The `typescript` package (version 7) runs the compiler in a separate
 * native process; `typescript/unstable/sync` talks to it synchronously.
 * As the name says, this API may still change in future versions.
 */
function compilerErrors(code: string): string[] {
  const api = new API({
    cwd: PROJECT_DIR,
    fs: createVirtualFileSystem({
      [CONFIG_FILE]: JSON.stringify({ compilerOptions, files: ["solution.ts"] }),
      [SOURCE_FILE]: code,
    }),
  });

  try {
    const snapshot = api.updateSnapshot({ openProjects: [CONFIG_FILE] });
    const project = snapshot.getProject(CONFIG_FILE);
    if (!project) {
      return ["The TypeScript project could not be loaded"];
    }

    // Syntax errors first: when the code doesn't parse, type errors add little.
    const syntactic = project.program.getSyntacticDiagnostics(SOURCE_FILE);
    const diagnostics =
      syntactic.length > 0 ? syntactic : project.program.getSemanticDiagnostics(SOURCE_FILE);

    return diagnostics.slice(0, MAX_COMPILER_ERRORS).map((d) => formatDiagnostic(code, d));
  } finally {
    api.close();
  }
}

/** Simple text checks, like a very small linter. */
function styleIssues(code: string): string[] {
  const issues: string[] = [];

  if (/catch\s*(\([^)]*\))?\s*\{\s*\}/.test(code)) {
    issues.push("Empty catch block found - errors are silently swallowed");
  }

  if (/:\s*any\b|\bas\s+any\b|<any>/.test(code)) {
    issues.push("Uses the `any` type - prefer a precise type or `unknown`");
  }

  if (/\bfunction\b|=>/.test(code) && !code.includes("/**")) {
    issues.push("Functions should have JSDoc comments");
  }

  if (/\/\/\s*(TODO|FIXME)/.test(code)) {
    issues.push("Code contains TODO/FIXME comments");
  }

  return issues;
}

/**
 * Run all the static checks on a piece of TypeScript code.
 *
 * Returns a readable report: the reflector adds it to its prompt.
 */
export function checkTypeScriptCode(code: string): string {
  const issues = [
    ...compilerErrors(code).map((error) => `Compiler: ${error}`),
    ...styleIssues(code).map((issue) => `Style: ${issue}`),
  ];

  if (issues.length === 0) {
    return "No major issues found. Code compiles in strict mode and passes basic checks.";
  }

  return `Issues found:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`;
}

/**
 * The same checker, wrapped as a LangChain tool.
 *
 * In this chapter the reflector calls it directly, at every iteration.
 * As a tool, it could also be given to a model with bindTools().
 */
export const runCodeCheck = tool(({ code }) => checkTypeScriptCode(code), {
  name: "run_code_check",
  description:
    "Statically check TypeScript code without running it: compile it in strict mode " +
    "and look for common style issues. Returns the list of issues found.",
  schema: z.object({
    code: z.string().describe("The TypeScript code to check"),
  }),
});
