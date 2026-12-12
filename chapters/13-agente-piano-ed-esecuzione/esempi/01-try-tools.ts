/**
 * Try the agent's tools by hand, without a model.
 *
 * During execution the agent calls these same tools, with arguments
 * written by the LLM. Here we write the arguments ourselves, to see
 * what each tool returns, including the errors that come back as text.
 *
 * Run with:
 *   npx tsx chapters/13-agente-piano-ed-esecuzione/esempi/01-try-tools.ts
 */
import { calculate, createSummary, searchDatabase, webSearch } from "./tools.ts";

console.log("search_database");
console.log("  Q1 sales     →", await searchDatabase.invoke({ query: "Q1 sales" }));
console.log("  Q4 sales     →", await searchDatabase.invoke({ query: "Get the Q4 sales figure" }));
console.log("  revenue      →", await searchDatabase.invoke({ query: "revenue" }));

console.log("\nweb_search");
console.log("  industry avg →", await webSearch.invoke({ query: "industry average growth" }));
console.log("  weather      →", await webSearch.invoke({ query: "weather" }));

console.log("\ncalculate");
const expressions = [
  "1200000 + 1450000 + 1600000 + 1800000", // annual revenue
  "(1800000 - 1200000) / 1200000 * 100", // growth from Q1 to Q4, in %
  "(1450000 - 1200000) / 1200000 * 100", // growth from Q1 to Q2, in %
  "1.12 ^ 2", // powers use ^
  "$1,200,000 + 1", // not a valid expression: the error comes back as text
];
for (const expression of expressions) {
  console.log(`  ${expression.padEnd(38)} →`, await calculate.invoke({ expression }));
}

console.log("\ncreate_summary");
console.log(
  " ",
  await createSummary.invoke({
    data: "Q1 Sales: $1,200,000. Q2 Sales: $1,450,000. Q3 Sales: $1,600,000. Q4 Sales: $1,800,000.",
  }),
);
