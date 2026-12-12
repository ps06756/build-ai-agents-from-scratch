/**
 * Reflection on a data processing task.
 *
 * The agent writes a function that summarizes a list of sales orders,
 * then critiques it and improves it until the code is production-ready
 * or the maximum number of iterations is reached.
 *
 * At the end, the example prints the final code and how the quality
 * scores changed from one iteration to the next.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/14-agenti-riflessivi/esempi/02-sales-summary.ts
 */
import { averageScore, reflectionAgent } from "./reflection-agent.ts";

const task =
  "Create a function that processes an array of objects representing sales data. " +
  "The function should calculate the total revenue, the average order value, " +
  "and return a summary object. Include proper error handling and precise types.";

// The other fields start from their defaults (iteration: 0, allReflections: []).
const result = await reflectionAgent.invoke({ task });

console.log("\n" + "=".repeat(60));
console.log("FINAL CODE");
console.log("=".repeat(60));
console.log(result.finalCode);

console.log("\n" + "=".repeat(60));
console.log(`QUALITY PROGRESSION (${result.allReflections.length} iterations)`);
console.log("=".repeat(60));

result.allReflections.forEach((reflection, index) => {
  console.log(
    `Iteration ${index + 1}: ${averageScore(reflection).toFixed(1)}/10 ` +
      `(correctness ${reflection.correctnessScore}, quality ${reflection.qualityScore}, ` +
      `completeness ${reflection.completenessScore}, documentation ${reflection.documentationScore})`,
  );
});
