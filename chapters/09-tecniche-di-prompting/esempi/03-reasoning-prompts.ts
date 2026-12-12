/**
 * Reasoning-oriented prompting with concise, verifiable answers.
 *
 * - Direct prompt: the model answers straight away.
 * - Reasoning-oriented prompt: the model works carefully, then returns the
 *   answer plus the calculation, one line per step, that you can check.
 * - Few-shot: one worked example fixes the format of the steps.
 * - Open-ended decision: a recommendation with a short rationale.
 *
 * For the word problems, the code computes the expected answer itself,
 * so you can compare it with the model's.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/03-reasoning-prompts.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

function printSection(title: string): void {
  console.log("\n" + "=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
}

const applesProblem = `A store has 15 apples. They sell 4 apples in the morning and 3 apples in the afternoon.
Then they receive a delivery of 12 apples. How many apples do they have now?`;

const expectedApples = 15 - 4 - 3 + 12;

// ---------------------------------------------------------------------------
// Example 1: direct answer
// ---------------------------------------------------------------------------

const directResponse = await llm.invoke(`${applesProblem}

Answer:`);

printSection("Direct answer");
console.log(directResponse.text);

// ---------------------------------------------------------------------------
// Example 2: reasoning-oriented prompt with a verifiable result
// ---------------------------------------------------------------------------

const reasoningResponse = await llm.invoke(`${applesProblem}

Work through the problem carefully before answering.
Reply with:
- the final answer on the first line
- then the arithmetic that checks it, one operation per line`);

printSection("Answer with the calculation to check");
console.log(reasoningResponse.text);
console.log(`\nExpected answer (computed in code): ${expectedApples}`);

// ---------------------------------------------------------------------------
// Example 3: few-shot, so the steps follow a fixed format
// ---------------------------------------------------------------------------

const expectedBooks = 45 - 12 - 8 + 20;

const fewShotResponse = await llm.invoke(`Solve these word problems. Show each calculation on its own line, then the answer.

Problem: A bakery made 24 cookies. They sold 8 cookies and baked 10 more. How many do they have?

Solution:
Step 1: Start with 24 cookies
Step 2: After selling 8: 24 - 8 = 16 cookies
Step 3: After baking 10 more: 16 + 10 = 26 cookies
Answer: 26 cookies

---

Now solve this problem:

Problem: A library has 45 books. They lend out 12 books in the morning and 8 books in the afternoon. Then they receive 20 new books. How many books do they have now?

Solution:`);

printSection("Few-shot, with a fixed format for the steps");
console.log(fewShotResponse.text);
console.log(`\nExpected answer (computed in code): ${expectedBooks}`);

// ---------------------------------------------------------------------------
// Example 4: a decision with a concise rationale
// ---------------------------------------------------------------------------

const decisionResponse = await llm.invoke(`Situation: A company wants to launch a new feature. The engineering team says it will take 3 weeks.
The marketing team wants it in 2 weeks for a planned campaign. The CEO says it must be perfect
before launch.

Question: What should the project manager recommend?

Weigh the constraints and the trade-offs carefully before you answer.
Then give your recommendation in one sentence, followed by at most three bullet points
that justify it. Do not include your intermediate notes.`);

printSection("Decision with a concise rationale");
console.log(decisionResponse.text);
