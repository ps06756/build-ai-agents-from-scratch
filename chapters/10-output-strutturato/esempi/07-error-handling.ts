/**
 * Handling invalid output from the model.
 *
 * withStructuredOutput() validates the answer with the Zod schema.
 * When validation fails it throws an OutputParserException. This example
 * shows two ways to deal with it:
 *   1. catch the exception and return a result object
 *   2. use includeRaw, which returns the raw message and parsed: null
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/10-output-strutturato/esempi/07-error-handling.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage } from "@langchain/core/messages";
import { OutputParserException } from "@langchain/core/output_parsers";
import { z } from "zod";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

const StrictUserInfo = z
  .object({
    name: z.string().min(2).max(50),
    age: z.number().int().min(0).max(150),
    email: z.email(),
  })
  .describe("User info with strict validation.");

type StrictUserInfo = z.infer<typeof StrictUserInfo>;

const extractor = llm.withStructuredOutput(StrictUserInfo, { method: "jsonSchema" });

// ---------------------------------------------------------------------------
// 1. Catch the exception
// ---------------------------------------------------------------------------

/** Either the data or an error message: TypeScript makes callers check which. */
type ExtractionResult = { success: true; data: StrictUserInfo } | { success: false; error: string };

async function extractWithErrorHandling(text: string): Promise<ExtractionResult> {
  try {
    const data = await extractor.invoke([new HumanMessage(text)]);
    return { success: true, data };
  } catch (error) {
    if (error instanceof OutputParserException) {
      // The model answered, but the answer doesn't match the schema.
      return { success: false, error: `Invalid output: ${error.message}` };
    }
    // Anything else: network errors, an invalid API key, rate limits...
    return { success: false, error: `Unexpected error: ${String(error)}` };
  }
}

const testCases = [
  "Name: Alice, Age: 30, Email: alice@example.com",
  "Name: Bob, Age: 25, Email: bob@example.com",
  // An age over 150 breaks the schema, if the model copies it as it is.
  "Name: Methuselah, Age: 969, Email: methuselah@example.com",
];

console.log("=== try/catch ===");
for (const text of testCases) {
  console.log(`Input: ${text}`);
  const result = await extractWithErrorHandling(text);
  if (result.success) {
    console.log(`  OK: ${JSON.stringify(result.data)}`);
  } else {
    console.log(`  Error: ${result.error}`);
  }
}
console.log();

// ---------------------------------------------------------------------------
// 2. includeRaw: get the raw message too, and parsed: null on failure
// ---------------------------------------------------------------------------

const extractorWithRaw = llm.withStructuredOutput(StrictUserInfo, {
  method: "jsonSchema",
  includeRaw: true,
});

console.log("=== includeRaw ===");
const { raw, parsed } = await extractorWithRaw.invoke([new HumanMessage(testCases[2])]);

// The declared type of parsed doesn't include null, but when validation
// fails LangChain returns null instead of throwing: widen the type to check it.
const user: StrictUserInfo | null = parsed;
if (user === null) {
  console.log("Validation failed. Raw model output:");
  console.log(raw.content);
} else {
  console.log(`OK: ${JSON.stringify(user)}`);
}
