/**
 * Reflection on an algorithm, with the full reflection history.
 *
 * The agent implements a binary search. At the end, the example prints
 * the final code, a summary of the improvement and, for every iteration,
 * the scores, strengths, weaknesses and suggested improvements.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/14-agenti-riflessivi/esempi/03-binary-search.ts
 */
import { averageScore, reflectionAgent } from "./reflection-agent.ts";

const task =
  "Implement a binary search function that finds an element in a sorted array. " +
  "Include edge case handling, precise types, and a comprehensive JSDoc comment " +
  "with examples and complexity analysis.";

const result = await reflectionAgent.invoke({ task });
const reflections = result.allReflections;

console.log("\n" + "=".repeat(60));
console.log("FINAL CODE");
console.log("=".repeat(60));
console.log(result.finalCode);

// ---------------------------------------------------------------------------
// Improvement summary
// ---------------------------------------------------------------------------

const first = reflections[0];
const last = reflections.at(-1);

if (first && last) {
  const initialScore = averageScore(first);
  const finalScore = averageScore(last);

  console.log("\n" + "=".repeat(60));
  console.log("IMPROVEMENT SUMMARY");
  console.log("=".repeat(60));
  console.log(`Total iterations: ${reflections.length}`);
  console.log(`Initial score:    ${initialScore.toFixed(1)}/10`);
  console.log(`Final score:      ${finalScore.toFixed(1)}/10`);
  console.log(`Improvement:      ${(finalScore - initialScore).toFixed(1)} points`);
}

// ---------------------------------------------------------------------------
// Detailed reflection history
// ---------------------------------------------------------------------------

reflections.forEach((reflection, index) => {
  console.log("\n" + "=".repeat(60));
  console.log(`ITERATION ${index + 1}`);
  console.log("=".repeat(60));

  console.log("Scores:");
  console.log(`  Correctness:   ${reflection.correctnessScore}/10`);
  console.log(`  Quality:       ${reflection.qualityScore}/10`);
  console.log(`  Completeness:  ${reflection.completenessScore}/10`);
  console.log(`  Documentation: ${reflection.documentationScore}/10`);
  console.log(`  Average:       ${averageScore(reflection).toFixed(1)}/10`);

  console.log("Strengths:");
  reflection.strengths.forEach((strength) => console.log(`  + ${strength}`));

  console.log("Weaknesses:");
  reflection.weaknesses.forEach((weakness) => console.log(`  - ${weakness}`));

  if (!reflection.isProductionReady) {
    console.log("Suggested improvements:");
    reflection.specificImprovements.forEach((improvement) => console.log(`  → ${improvement}`));
  }
});
