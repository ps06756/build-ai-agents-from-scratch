/**
 * Call the agent's tools directly, without a model.
 *
 * Before giving tools to an agent, it pays to check what they return,
 * including when the input is wrong: the calculator returns the error as
 * text instead of throwing, so the agent can read it and try again.
 *
 * Run with:
 *   npx tsx chapters/12-agente-react/esempi/01-test-tools.ts
 */
import { calculator, getWeather, tools, webSearch } from "./tools.ts";

console.log("Available tools:");
for (const t of tools) {
  console.log(`  - ${t.name}: ${t.description}`);
}

console.log("\ncalculator, valid expressions:");
for (const expression of ["15 * 23 + 100", "2.2 * 1000000 * 2", "330 / 299792458", "2 ^ 10"]) {
  console.log(`  ${expression}  →  ${await calculator.invoke({ expression })}`);
}

console.log("\ncalculator, invalid expressions:");
for (const expression of ["2 ** 10", "15 * ", "population * 2", "process.exit()"]) {
  console.log(`  ${expression}  →  ${await calculator.invoke({ expression })}`);
}

console.log("\nweb_search:");
for (const query of ["Paris population", "Eiffel Tower height", "Best pizza in Naples"]) {
  console.log(`  ${query}  →  ${await webSearch.invoke({ query })}`);
}

console.log("\nget_weather:");
for (const location of ["Paris", "Rome"]) {
  console.log(`  ${location}  →  ${await getWeather.invoke({ location })}`);
}
