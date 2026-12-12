/**
 * Zero-shot vs few-shot prompting on the same sentiment analysis task.
 *
 * - Zero-shot: the prompt describes the task, with no examples.
 * - Few-shot: the prompt shows three labelled examples first, so the model
 *   copies their labels and their format.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/01-zero-shot-vs-few-shot.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// Zero-shot: only the task description
// ---------------------------------------------------------------------------

const zeroShotPrompt = `Classify the sentiment of the following text as positive, negative, or neutral.

Text: "The service was okay, nothing special but not terrible either."

Sentiment:`;

// A plain string is sent to the model as a single user message.
const zeroShotResponse = await llm.invoke(zeroShotPrompt);

console.log("=".repeat(60));
console.log("Zero-shot response");
console.log("=".repeat(60));
console.log(zeroShotResponse.text);

// ---------------------------------------------------------------------------
// Few-shot: the same task, with three examples before the real input
// ---------------------------------------------------------------------------

const fewShotPrompt = `Classify the sentiment of the following texts as positive, negative, or neutral.

Examples:

Text: "I absolutely loved this product! Best purchase ever!"
Sentiment: positive

Text: "This was a complete waste of money. Very disappointed."
Sentiment: negative

Text: "It works as expected. Does the job."
Sentiment: neutral

Now classify this:

Text: "The service was okay, nothing special but not terrible either."
Sentiment:`;

const fewShotResponse = await llm.invoke(fewShotPrompt);

console.log("\n" + "=".repeat(60));
console.log("Few-shot response");
console.log("=".repeat(60));
console.log(fewShotResponse.text);
