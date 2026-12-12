/**
 * Zod schemas for every kind of field:
 *   - basic types: string, number, integer, boolean
 *   - optional fields
 *   - constrained choices with z.enum()
 *   - arrays and nested objects
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/10-output-strutturato/esempi/02-schema-types.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage } from "@langchain/core/messages";
import { z } from "zod";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// 1. Basic types
// ---------------------------------------------------------------------------

const Product = z
  .object({
    name: z.string().describe("Product name"),
    price: z.number().describe("Price in USD"),
    inStock: z.boolean().describe("Whether the product is in stock"),
    quantity: z.number().int().describe("Number of items available"),
  })
  .describe("Information about a product.");

const product = await llm
  .withStructuredOutput(Product, { method: "jsonSchema" })
  .invoke([
    new HumanMessage(
      "We have the MacBook Pro laptop available for $1,299.99. Currently 15 units in stock.",
    ),
  ]);

console.log("=== Basic types ===");
console.log(`Name: ${product.name}`);
console.log(`Price: $${product.price.toFixed(2)}`);
console.log(`In stock: ${product.inStock}`);
console.log(`Quantity: ${product.quantity}\n`);

// ---------------------------------------------------------------------------
// 2. Optional fields
// ---------------------------------------------------------------------------

const Contact = z
  .object({
    name: z.string(),
    email: z.string(),
    // The model can leave this field out when the text doesn't mention it.
    phone: z.string().optional().describe("Phone number, if mentioned"),
  })
  .describe("Contact information.");

const contactExtractor = llm.withStructuredOutput(Contact, { method: "jsonSchema" });

console.log("=== Optional fields ===");
for (const text of ["Sarah Johnson, email: sarah@email.com, phone: 555-1234", "Mike Smith, email: mike@email.com"]) {
  const contact = await contactExtractor.invoke([new HumanMessage(text)]);
  // contact.phone has type string | undefined: TypeScript makes you handle both cases.
  console.log(`${contact.name} <${contact.email}>, phone: ${contact.phone ?? "not provided"}`);
}
console.log();

// ---------------------------------------------------------------------------
// 3. Constrained choices with z.enum()
// ---------------------------------------------------------------------------

const TicketClassification = z
  .object({
    category: z.enum(["technical", "billing", "general"]).describe("The category of the support ticket"),
    priority: z.enum(["low", "medium", "high", "urgent"]).describe("Priority level of the ticket"),
    summary: z.string().describe("Brief summary of the issue"),
  })
  .describe("Classify a support ticket.");

const classifier = llm.withStructuredOutput(TicketClassification, { method: "jsonSchema" });

const tickets = [
  "My password reset link isn't working and I can't access my account!",
  "I was charged twice for my subscription this month.",
  "How do I change my email address?",
];

console.log("=== Constrained choices ===");
for (const ticket of tickets) {
  const result = await classifier.invoke([new HumanMessage(ticket)]);
  // result.category has type "technical" | "billing" | "general".
  console.log(`Ticket: ${ticket}`);
  console.log(`  ${result.category} / ${result.priority}: ${result.summary}`);
}
console.log();

// ---------------------------------------------------------------------------
// 4. Arrays and nested objects
// ---------------------------------------------------------------------------

const Task = z
  .object({
    title: z.string(),
    completed: z.boolean(),
  })
  .describe("A single task.");

const TodoList = z
  .object({
    tasks: z.array(Task).describe("List of tasks mentioned"),
    owner: z.string().describe("Person responsible for these tasks"),
  })
  .describe("Extract tasks from text.");

const todoList = await llm.withStructuredOutput(TodoList, { method: "jsonSchema" }).invoke([
  new HumanMessage(`John's tasks for today:
1. Finish the report (done)
2. Call the client
3. Review pull requests (completed)
4. Schedule team meeting`),
]);

console.log("=== Arrays and nested objects ===");
console.log(`Tasks for: ${todoList.owner}`);
todoList.tasks.forEach((task, i) => {
  console.log(`${i + 1}. [${task.completed ? "x" : " "}] ${task.title}`);
});
