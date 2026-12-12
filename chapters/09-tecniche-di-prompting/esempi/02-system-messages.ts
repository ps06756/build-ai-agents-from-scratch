/**
 * System, user and AI messages.
 *
 * - A system message sets the role, the rules and the output format.
 * - The same kind of question gets very different answers with different
 *   system messages (a customer support agent, a TypeScript expert).
 * - In a multi-turn conversation, you send the whole history each time,
 *   including the model's previous answers.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/02-system-messages.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { type BaseMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

function printSection(title: string): void {
  console.log("\n" + "=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
}

// ---------------------------------------------------------------------------
// Example 1: a customer support agent
// ---------------------------------------------------------------------------

const supportResponse = await llm.invoke([
  new SystemMessage(`You are a helpful customer support agent for an e-commerce company.

Guidelines:
- Always be polite and empathetic
- If you don't know something, admit it and offer to escalate
- Keep responses concise (2-3 sentences)
- Always end by asking if there's anything else you can help with`),
  new HumanMessage("My package hasn't arrived yet. It's been 5 days!"),
]);

printSection("Customer support agent");
console.log(supportResponse.text);

// ---------------------------------------------------------------------------
// Example 2: a technical expert
// ---------------------------------------------------------------------------

const expertResponse = await llm.invoke([
  new SystemMessage(`You are a senior software engineer specializing in TypeScript and Node.js.

When answering questions:
- Provide code examples
- Explain best practices
- Point out potential pitfalls
- Keep explanations clear and concise`),
  new HumanMessage("How do I read a CSV file in Node.js?"),
]);

printSection("Technical expert");
console.log(expertResponse.text);

// ---------------------------------------------------------------------------
// Example 3: a multi-turn conversation
// ---------------------------------------------------------------------------

const conversation: BaseMessage[] = [
  new SystemMessage("You are a helpful math tutor. Explain concepts clearly with examples."),
  new HumanMessage("What is a prime number?"),
];

const firstAnswer = await llm.invoke(conversation);

printSection("Multi-turn conversation");
console.log("Human: What is a prime number?");
console.log(`AI: ${firstAnswer.text}\n`);

// The model keeps no memory between calls: add its answer to the history,
// then the follow-up question, and send everything again.
conversation.push(firstAnswer);
conversation.push(new HumanMessage("Is 1 a prime number?"));

const secondAnswer = await llm.invoke(conversation);

console.log("Human: Is 1 a prime number?");
console.log(`AI: ${secondAnswer.text}`);
