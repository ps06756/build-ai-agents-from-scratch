/**
 * The problem and the solution: free text versus structured output.
 *
 * The same extraction task, done twice:
 *   1. with a plain call, the model returns a string you have to parse
 *   2. with withStructuredOutput(), the model returns a typed object
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/10-output-strutturato/esempi/01-text-vs-structured.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage } from "@langchain/core/messages";
import { z } from "zod";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

const text = "Hi, I'm John Doe. You can reach me at john@example.com. I'm 28 years old.";

// ---------------------------------------------------------------------------
// 1. Without structured output: the answer is just a string
// ---------------------------------------------------------------------------

const prompt = `Extract the following information from this text:
- Name
- Email
- Age

Text: "${text}"

Return as JSON.`;

const response = await llm.invoke([new HumanMessage(prompt)]);

console.log("Unstructured response:");
console.log(response.content);
// Even when it looks like JSON, it is still text: you would have to
// parse it, check every field and convert the age to a number yourself.
console.log(`Type: ${typeof response.content}\n`);

// ---------------------------------------------------------------------------
// 2. With structured output: define a schema, get a typed object back
// ---------------------------------------------------------------------------

const UserInfo = z
  .object({
    name: z.string().describe("The person's full name"),
    email: z.string().describe("The person's email address"),
    age: z.number().int().describe("The person's age in years"),
  })
  .describe("Extract user information from text.");

// The TypeScript type comes from the schema: no need to write it twice.
type UserInfo = z.infer<typeof UserInfo>;

// "jsonSchema" uses Anthropic's native structured output (see the README).
const structuredLlm = llm.withStructuredOutput(UserInfo, { method: "jsonSchema" });

const user: UserInfo = await structuredLlm.invoke([new HumanMessage(text)]);

console.log("Structured response:");
console.log(user);
console.log(`Name: ${user.name}`);
console.log(`Email: ${user.email}`);
// A real number: you can compare it without converting anything.
console.log(`Age: ${user.age} (adult: ${user.age >= 18})`);
