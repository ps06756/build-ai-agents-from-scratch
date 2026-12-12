/**
 * The validation tool of the reflection agent, on its own.
 *
 * Runs the static checker from code-checker.ts on three hand-written
 * snippets: a clean one, one with a type error, and one that doesn't
 * even parse. The code is compiled and inspected, never executed.
 *
 * No model is involved, so no API key is needed.
 *
 * Run with:
 *   npx tsx chapters/14-agenti-riflessivi/esempi/01-code-checker.ts
 */
import { runCodeCheck } from "./code-checker.ts";

const samples = [
  {
    title: "Sample 1: Clean code",
    code: `/**
 * Return the largest number in a non-empty list.
 * @throws {RangeError} if the list is empty
 */
export function maxOf(values: readonly number[]): number {
  if (values.length === 0) {
    throw new RangeError("values must not be empty");
  }
  return Math.max(...values);
}`,
  },
  {
    title: "Sample 2: Type error, no JSDoc, explicit any",
    code: `export function average(values: number[]): string {
  const total = values.reduce((sum, value) => sum + value, 0);
  return total / values.length;
}

export function parse(input: any) {
  return input.trim();
}`,
  },
  {
    title: "Sample 3: Syntax error and empty catch",
    code: `/** Read a number from a string. */
export function toNumber(text: string): number {
  try {
    return Number.parseFloat(text;
  } catch {}
}`,
  },
];

for (const { title, code } of samples) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));

  // A tool can be invoked directly with its arguments, without a model.
  const report = await runCodeCheck.invoke({ code });

  console.log(`${report}\n`);
}
