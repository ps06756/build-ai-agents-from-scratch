/**
 * Validating data with Zod, without calling a model.
 *
 * withStructuredOutput() checks the model's answer against your schema.
 * This example runs the same kind of check by hand, on good and bad data,
 * so you can see what passes, what fails and why.
 *
 * No API key needed. Run with:
 *   npx tsx chapters/10-output-strutturato/esempi/03-zod-validation.ts
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// A schema with constraints
// ---------------------------------------------------------------------------

const StrictUserInfo = z
  .object({
    name: z.string().min(2).max(50).describe("The person's full name"),
    age: z.number().int().min(0).max(150).describe("Age in years"),
    email: z.email().describe("Email address"),
  })
  .describe("User info with strict validation.");

type StrictUserInfo = z.infer<typeof StrictUserInfo>;

// ---------------------------------------------------------------------------
// 1. safeParse: never throws, returns success or a list of issues
// ---------------------------------------------------------------------------

// Pretend these JSON strings came back from a model.
const candidates = [
  '{"name": "Alice", "age": 30, "email": "alice@example.com"}',
  '{"name": "Bob", "age": "25", "email": "bob@example.com"}',
  '{"name": "Z", "age": 200, "email": "not-an-email"}',
  '{"name": "Carol", "email": "carol@example.com"}',
];

console.log("=== safeParse ===");
for (const json of candidates) {
  console.log(`Input: ${json}`);
  const result = StrictUserInfo.safeParse(JSON.parse(json));

  if (result.success) {
    // Here result.data has type StrictUserInfo.
    const user: StrictUserInfo = result.data;
    console.log(`  OK: ${user.name}, ${user.age} years old\n`);
  } else {
    // Each issue says which field failed and why.
    for (const issue of result.error.issues) {
      console.log(`  Error in "${issue.path.join(".")}": ${issue.message}`);
    }
    console.log();
  }
}

// ---------------------------------------------------------------------------
// 2. parse: returns the data or throws a ZodError
// ---------------------------------------------------------------------------

console.log("=== parse ===");
try {
  StrictUserInfo.parse({ name: "Dave", age: -5, email: "dave@example.com" });
} catch (error) {
  if (error instanceof z.ZodError) {
    console.log("ZodError:");
    console.log(z.prettifyError(error));
  } else {
    throw error;
  }
}
console.log();

// ---------------------------------------------------------------------------
// 3. Optional fields and default values
// ---------------------------------------------------------------------------

const Contact = z.object({
  name: z.string().describe("Full name"),
  email: z.string().describe("Email address"),
  phone: z.string().optional().describe("Phone number, if mentioned"),
  preferredContact: z.enum(["email", "phone"]).default("email").describe("How to reach this person"),
});

console.log("=== Optional fields and defaults ===");
console.log(Contact.parse({ name: "Mike Smith", email: "mike@email.com" }));
console.log(Contact.parse({ name: "Sarah Johnson", email: "sarah@email.com", phone: "555-1234", preferredContact: "phone" }));
console.log();

// ---------------------------------------------------------------------------
// 4. What the model sees: the schema as JSON Schema
// ---------------------------------------------------------------------------

// LangChain converts the Zod schema to JSON Schema before sending it to the
// model. The .describe() texts become "description" fields, z.enum() becomes
// "enum", and only the fields without .optional() are "required".
console.log("=== JSON Schema ===");
console.log(JSON.stringify(z.toJSONSchema(Contact), null, 2));
