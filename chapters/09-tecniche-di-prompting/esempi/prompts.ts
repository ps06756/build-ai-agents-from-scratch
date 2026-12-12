/**
 * Reusable prompt templates used by the other examples in this folder.
 *
 * - sentimentTemplate:      a text template with one variable
 * - roleTemplate:           a chat template with a system and a user message
 * - emailTemplate:          a chat template with several variables
 * - conversationalTemplate: a chat template with the conversation history
 * - mathTutorTemplate:      system message + few-shot example + history +
 *                           a request for a concise, verifiable answer
 *
 * This module only defines the templates: it calls no model and needs
 * no API key.
 */
import { ChatPromptTemplate, MessagesPlaceholder, PromptTemplate } from "@langchain/core/prompts";

/**
 * A plain text template. Variables go between single braces.
 *
 * `fromTemplate` reads the variable names from the string itself, so
 * TypeScript knows that `format()` needs `{ text: ... }`.
 */
export const sentimentTemplate = PromptTemplate.fromTemplate(
  `Analyze the sentiment of the following text and classify it as positive, negative, or neutral.

Text: {text}

Sentiment:`,
);

/**
 * A chat template: each message has a role and its own placeholders.
 * The same template can turn the model into a code reviewer, a writing
 * tutor, and so on.
 */
export const roleTemplate = ChatPromptTemplate.fromMessages([
  ["system", "You are a {role}. {instructions}"],
  ["human", "{user_input}"],
]);

/** A chat template with several variables in the same message. */
export const emailTemplate = ChatPromptTemplate.fromMessages([
  ["system", "You are a professional email writer. Write clear, concise, and polite emails."],
  [
    "human",
    `Write a {tone} email about {subject} to {recipient}.

Key points to include:
{key_points}`,
  ],
]);

/**
 * A chat template that keeps the conversation context.
 *
 * `MessagesPlaceholder("chat_history")` is replaced by the list of messages
 * passed in the `chat_history` variable: zero, one or many.
 */
export const conversationalTemplate = ChatPromptTemplate.fromMessages([
  ["system", "You are a helpful AI assistant. Maintain context from previous messages."],
  new MessagesPlaceholder("chat_history"),
  ["human", "{input}"],
]);

/**
 * Combines the techniques of this chapter in a single template:
 *
 * 1. a system message with the role, the rules and the output format
 * 2. a few-shot example, written as a user/assistant exchange
 * 3. the conversation history
 * 4. the new question
 */
export const mathTutorTemplate = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a patient math tutor for middle school students.

Rules:
- Work through each problem carefully before answering.
- Reply with the final answer on the first line.
- Then list the calculations that check it, one operation per line.
- Do not include your intermediate notes or any other text.`,
  ],
  // Few-shot example: shows the expected format with a solved problem.
  ["human", "A bakery made 24 cookies. They sold 8 cookies and baked 10 more. How many do they have?"],
  ["ai", "Answer: 26 cookies\n24 - 8 = 16\n16 + 10 = 26"],
  new MessagesPlaceholder("chat_history"),
  ["human", "{question}"],
]);
