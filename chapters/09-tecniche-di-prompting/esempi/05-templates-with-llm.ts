/**
 * Using the prompt templates of prompts.ts with a model.
 *
 * - template.pipe(llm) builds a chain: the template formats the input,
 *   then the model answers.
 * - The same chain is reused with different inputs.
 * - The conversational template receives the history at every turn.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/05-templates-with-llm.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { type BaseMessage, HumanMessage } from "@langchain/core/messages";
import { conversationalTemplate, emailTemplate, roleTemplate, sentimentTemplate } from "./prompts.ts";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

function printSection(title: string): void {
  console.log("\n" + "=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
}

// ---------------------------------------------------------------------------
// 1. One text template, many inputs
// ---------------------------------------------------------------------------

const sentimentChain = sentimentTemplate.pipe(llm);

printSection("Sentiment analysis");
const texts = [
  "This product is amazing! I love it!",
  "Terrible experience. Would not recommend.",
  "It's okay, does what it's supposed to do.",
];

for (const text of texts) {
  const response = await sentimentChain.invoke({ text });
  console.log(`Text: ${text}`);
  console.log(`Result: ${response.text}`);
  console.log("-".repeat(60));
}

// ---------------------------------------------------------------------------
// 2. One chat template, two roles
// ---------------------------------------------------------------------------

const roleChain = roleTemplate.pipe(llm);

const codeReview = await roleChain.invoke({
  role: "senior code reviewer",
  instructions: "Provide constructive feedback on code quality, best practices, and potential improvements.",
  user_input: "Review this TypeScript function: const calc = (a: any, b: any) => a + b;",
});

printSection("Code review");
console.log(codeReview.text);

const writingFeedback = await roleChain.invoke({
  role: "writing tutor",
  instructions: "Help improve writing by suggesting better word choices, sentence structure, and clarity.",
  user_input: "Make this better: The thing was very good and I liked it a lot.",
});

printSection("Writing feedback");
console.log(writingFeedback.text);

// ---------------------------------------------------------------------------
// 3. A template with several variables
// ---------------------------------------------------------------------------

const emailChain = emailTemplate.pipe(llm);

const emails = [
  {
    tone: "formal",
    subject: "project delay",
    recipient: "the client",
    key_points: "- Delay of 2 weeks\n- Due to unforeseen technical issues\n- New timeline commitment",
  },
  {
    tone: "friendly",
    subject: "meeting confirmation",
    recipient: "team members",
    key_points: "- Meeting on Friday at 2 PM\n- Zoom link will be shared\n- Please prepare updates",
  },
];

for (const email of emails) {
  const response = await emailChain.invoke(email);
  printSection(`Email: ${email.tone} email about ${email.subject}`);
  console.log(response.text);
}

// ---------------------------------------------------------------------------
// 4. A template with the conversation history
// ---------------------------------------------------------------------------

const conversationChain = conversationalTemplate.pipe(llm);
const chatHistory: BaseMessage[] = [];

printSection("Conversation with history");

for (const input of ["What's the capital of France?", "What's the population of that city?"]) {
  const response = await conversationChain.invoke({ chat_history: chatHistory, input });
  console.log(`Human: ${input}`);
  console.log(`AI: ${response.text}\n`);

  // Save the exchange, so the next turn can refer to it ("that city").
  chatHistory.push(new HumanMessage(input), response);
}
