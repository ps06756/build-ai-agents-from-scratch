/**
 * Combining the techniques: a math tutor built on mathTutorTemplate.
 *
 * The template in prompts.ts puts together:
 * - a system message with the role, the rules and the output format
 * - a few-shot example that shows a solved problem
 * - the conversation history (MessagesPlaceholder)
 * - a request for a concise answer with calculations you can check
 *
 * The code computes the expected answers, so you can compare them with
 * the model's.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/06-combined-techniques.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { type BaseMessage, HumanMessage } from "@langchain/core/messages";
import { mathTutorTemplate } from "./prompts.ts";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

const tutor = mathTutorTemplate.pipe(llm);
const chatHistory: BaseMessage[] = [];

const turns = [
  {
    question:
      "A train leaves the station with 120 passengers. At the first stop, 36 get off and 16 get on. " +
      "At the second stop, half of the passengers get off. How many passengers are left?",
    expected: (120 - 36 + 16) / 2,
  },
  {
    // A follow-up question: it only makes sense with the history.
    question: "And if 10 more passengers get on at the third stop?",
    expected: (120 - 36 + 16) / 2 + 10,
  },
];

for (const [index, { question, expected }] of turns.entries()) {
  const response = await tutor.invoke({ chat_history: chatHistory, question });

  console.log("=".repeat(60));
  console.log(`Turn ${index + 1}`);
  console.log("=".repeat(60));
  console.log(`Question: ${question}\n`);
  console.log(response.text);
  console.log(`\nExpected answer (computed in code): ${expected}\n`);

  chatHistory.push(new HumanMessage(question), response);
}
