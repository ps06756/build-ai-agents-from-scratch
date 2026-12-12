/**
 * Run the calculator agent on three questions:
 * a simple calculation, a multi-step calculation and a question
 * that needs no tools.
 *
 * One call to graph.invoke() runs the whole agent loop:
 * the graph calls the model, runs the tools it asks for,
 * sends the results back and stops when the model has its answer.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/06-tool-calling-automatico/esempi/02-run-agent.ts
 */
import { describeMessage, graph } from "./calculator-agent.ts";

const examples = [
  { title: "Example 1: Simple math", question: "What is 25 multiplied by 4?" },
  { title: "Example 2: Multi-step math", question: "What is (10 + 5) multiplied by 3?" },
  { title: "Example 3: No tools needed", question: "What is the capital of France?" },
];

for (const { title, question } of examples) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
  console.log(`User: ${question}\n`);

  // Just invoke the graph: it handles the whole loop.
  const result = await graph.invoke({
    messages: [{ role: "user", content: question }],
  });

  // The final state holds the whole conversation, tool calls included.
  console.log(`What happened (${result.messages.length} messages):`);
  for (const message of result.messages) {
    console.log(`  ${describeMessage(message)}`);
  }

  console.log(`\nAssistant: ${result.messages.at(-1)?.text}\n`);
}
