/**
 * Step 4: execute the workflow on three different articles.
 *
 * Run with:
 *   npx tsx chapters/02-grafi-di-workflow-semplici/esempi/01-run-workflow.ts
 */
import { graph } from "./article-graph.ts";

const examples = [
  {
    title: "Example 1: Technology Article",
    articleText:
      "Artificial intelligence and machine learning are transforming the technology industry. " +
      "Recent advances in computer science have enabled new software applications that can " +
      "process data more efficiently than ever before.",
  },
  {
    title: "Example 2: Science Article",
    articleText:
      "A groundbreaking research study has revealed new insights into climate patterns. " +
      "Scientists have been conducting experiments to better understand environmental changes.",
  },
  {
    title: "Example 3: Short Business Article",
    articleText: "Market trends indicate strong growth in the economy.",
  },
];

for (const { title, articleText } of examples) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
  console.log(`\nInput article:\n${articleText}\n`);
  console.log("Executing workflow...\n");

  // The initial state only needs the input field.
  // Each node adds its own fields as the graph runs.
  const finalState = await graph.invoke({ articleText });

  console.log("\nWorkflow complete! Final state:");
  console.log(`  Word Count: ${finalState.wordCount}`);
  console.log(`  Topic:      ${finalState.topic}`);
  console.log(`  Summary:    ${finalState.summary}\n`);
}
