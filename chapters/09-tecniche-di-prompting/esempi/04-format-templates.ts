/**
 * Formatting prompt templates, without calling a model.
 *
 * Shows what each template in prompts.ts produces:
 * - format() on a PromptTemplate returns a string
 * - formatMessages() on a ChatPromptTemplate returns a list of messages
 * - MessagesPlaceholder expands to the messages of the history
 * - a missing variable is an error
 *
 * No API key is needed.
 *
 * Run with:
 *   npx tsx chapters/09-tecniche-di-prompting/esempi/04-format-templates.ts
 */
import { AIMessage, type BaseMessage, HumanMessage } from "@langchain/core/messages";
import {
  conversationalTemplate,
  emailTemplate,
  mathTutorTemplate,
  roleTemplate,
  sentimentTemplate,
} from "./prompts.ts";

function printSection(title: string): void {
  console.log("\n" + "=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
}

function printMessages(messages: BaseMessage[]): void {
  for (const message of messages) {
    console.log(`[${message.type}] ${message.text}`);
  }
}

// ---------------------------------------------------------------------------
// 1. PromptTemplate: a string with placeholders
// ---------------------------------------------------------------------------

printSection("PromptTemplate");
console.log("Input variables:", sentimentTemplate.inputVariables);

const sentimentPrompt = await sentimentTemplate.format({ text: "This product is amazing! I love it!" });
console.log(sentimentPrompt);

// ---------------------------------------------------------------------------
// 2. ChatPromptTemplate: one template, two different roles
// ---------------------------------------------------------------------------

printSection("ChatPromptTemplate: code reviewer");
console.log("Input variables:", roleTemplate.inputVariables);

printMessages(
  await roleTemplate.formatMessages({
    role: "senior code reviewer",
    instructions: "Provide constructive feedback on code quality, best practices, and potential improvements.",
    user_input: "Review this TypeScript function: const calc = (a: any, b: any) => a + b;",
  }),
);

printSection("ChatPromptTemplate: writing tutor");
printMessages(
  await roleTemplate.formatMessages({
    role: "writing tutor",
    instructions: "Help improve writing by suggesting better word choices, sentence structure, and clarity.",
    user_input: "Make this better: The thing was very good and I liked it a lot.",
  }),
);

// ---------------------------------------------------------------------------
// 3. A template with several variables
// ---------------------------------------------------------------------------

printSection("Template with several variables");
printMessages(
  await emailTemplate.formatMessages({
    tone: "formal",
    subject: "project delay",
    recipient: "the client",
    key_points: "- Delay of 2 weeks\n- Due to unforeseen technical issues\n- New timeline commitment",
  }),
);

// ---------------------------------------------------------------------------
// 4. MessagesPlaceholder: the conversation history
// ---------------------------------------------------------------------------

printSection("MessagesPlaceholder: empty history");
console.log("Input variables:", conversationalTemplate.inputVariables);
printMessages(
  await conversationalTemplate.formatMessages({
    chat_history: [],
    input: "What's the capital of France?",
  }),
);

printSection("MessagesPlaceholder: history with one exchange");
printMessages(
  await conversationalTemplate.formatMessages({
    chat_history: [
      new HumanMessage("What's the capital of France?"),
      new AIMessage("The capital of France is Paris."),
    ],
    input: "What's the population of that city?",
  }),
);

// ---------------------------------------------------------------------------
// 5. All the techniques together
// ---------------------------------------------------------------------------

printSection("Combined template (system + few-shot + history)");
printMessages(
  await mathTutorTemplate.formatMessages({
    chat_history: [],
    question: "A school has 120 students. 30 move away and 15 new students join. How many students are there now?",
  }),
);

// ---------------------------------------------------------------------------
// 6. A missing variable is an error
// ---------------------------------------------------------------------------

printSection("Missing variable");
try {
  // `fromMessages` does not infer the variable names, so TypeScript
  // accepts this call: the check happens when the template is formatted.
  await roleTemplate.formatMessages({ role: "writing tutor", instructions: "Be concise." });
} catch (error) {
  // The error message ends with a troubleshooting URL: keep the first line.
  const message = error instanceof Error ? error.message : String(error);
  console.log("Error:", message.split("\n")[0]);
}
