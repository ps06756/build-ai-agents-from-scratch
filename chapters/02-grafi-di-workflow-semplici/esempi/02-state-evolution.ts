/**
 * Trace how the state evolves, by calling the nodes by hand
 * and merging each update the same way the graph does.
 *
 * Run with:
 *   npx tsx chapters/02-grafi-di-workflow-semplici/esempi/02-state-evolution.ts
 */
import {
  analyzeContent,
  extractInfo,
  generateSummary,
  type ArticleStateType,
} from "./article-graph.ts";

// The cast is only needed because we start with a partial state:
// when the graph runs, it fills in the missing fields for us.
let state = { articleText: "Technology is advancing rapidly." } as ArticleStateType;

console.log("Initial state:");
console.log(JSON.stringify(state, null, 2), "\n");

for (const node of [extractInfo, analyzeContent, generateSummary]) {
  const update = node(state);
  // This spread is what the graph does after every node:
  // it merges the partial update into the existing state.
  state = { ...state, ...update };

  console.log(`After ${node.name}:`);
  console.log(JSON.stringify(state, null, 2), "\n");
}

console.log("Key insight: each node only returns the fields it updates.");
console.log("The graph merges those updates into the existing state.");
