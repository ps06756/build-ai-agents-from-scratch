/**
 * Conditional routing on structured output: an email router.
 *
 *   START → classify → [CONDITIONAL]
 *                         ├─→ urgent    → END
 *                         ├─→ important → END
 *                         ├─→ spam      → END
 *                         └─→ routine   → END
 *
 * The model classifies the email with a z.enum() field. The routing
 * function reads that field: it can only be one of the four categories.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/10-output-strutturato/esempi/06-email-router.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// Schema and state
// ---------------------------------------------------------------------------

const EmailClassification = z
  .object({
    category: z.enum(["urgent", "important", "spam", "routine"]).describe("Email category"),
    confidence: z.number().describe("Confidence score from 0 to 1"),
    actionRequired: z.boolean().describe("Whether action is required"),
  })
  .describe("Classify an email.");

type EmailClassification = z.infer<typeof EmailClassification>;

const EmailState = Annotation.Root({
  emailText: Annotation<string>,
  classification: Annotation<EmailClassification>,
  result: Annotation<string>,
});

type State = typeof EmailState.State;
type Update = typeof EmailState.Update;

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

const emailClassifier = llm.withStructuredOutput(EmailClassification, { method: "jsonSchema" });

async function classifyEmail(state: State): Promise<Update> {
  const classification = await emailClassifier.invoke([
    new SystemMessage("Classify emails into categories."),
    new HumanMessage(state.emailText),
  ]);

  console.log(
    `[classify] Category: ${classification.category}, confidence: ${classification.confidence.toFixed(2)}`,
  );
  return { classification };
}

function handleUrgent(_state: State): Update {
  console.log("[urgent] Priority handling!");
  return { result: "Moved to urgent queue and notified manager" };
}

function handleImportant(_state: State): Update {
  console.log("[important] Standard handling");
  return { result: "Added to today's task list" };
}

function handleSpam(_state: State): Update {
  console.log("[spam] Filtering spam");
  return { result: "Moved to spam folder" };
}

function handleRoutine(_state: State): Update {
  console.log("[routine] Routine processing");
  return { result: "Filed for later review" };
}

// ---------------------------------------------------------------------------
// Routing function
// ---------------------------------------------------------------------------

/**
 * Route on the category chosen by the model.
 *
 * The return type comes straight from the schema:
 * "urgent" | "important" | "spam" | "routine".
 * Each category is also the name of a node.
 */
function routeEmail(state: State): EmailClassification["category"] {
  return state.classification.category;
}

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const graph = new StateGraph(EmailState)
  .addNode("classify", classifyEmail)
  .addNode("urgent", handleUrgent)
  .addNode("important", handleImportant)
  .addNode("spam", handleSpam)
  .addNode("routine", handleRoutine)
  .addEdge(START, "classify")
  .addConditionalEdges("classify", routeEmail, ["urgent", "important", "spam", "routine"])
  .addEdge("urgent", END)
  .addEdge("important", END)
  .addEdge("spam", END)
  .addEdge("routine", END)
  .compile();

// ---------------------------------------------------------------------------
// Test with different emails
// ---------------------------------------------------------------------------

const emails = [
  "URGENT: Server down! Production is affected. Need immediate attention!",
  "Meeting reminder: Team sync tomorrow at 2 PM",
  "Congratulations! You've won $1,000,000! Click here to claim!",
  "Weekly newsletter: Top articles from this week",
];

for (const emailText of emails) {
  console.log("=".repeat(60));
  console.log(`Email: ${emailText}`);
  console.log("=".repeat(60));

  const result = await graph.invoke({ emailText });

  console.log(`Result: ${result.result}\n`);
}
