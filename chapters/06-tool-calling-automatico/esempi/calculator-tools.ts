/**
 * The calculator tools shared by every example in this chapter.
 *
 * This module only creates the tools: it does not call a model,
 * so it can be imported without an API key.
 */
import { tool } from "@langchain/core/tools";
import { z } from "zod";

/** Multiply two numbers together. */
export const multiply = tool(({ a, b }) => a * b, {
  name: "multiply",
  description: "Multiply two numbers together. Returns the product of a and b.",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

/** Add two numbers together. */
export const add = tool(({ a, b }) => a + b, {
  name: "add",
  description: "Add two numbers together. Returns the sum of a and b.",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

/**
 * Divide two numbers.
 *
 * Dividing by zero returns an error message instead of throwing,
 * so the model can read it and tell the user what went wrong.
 */
export const divide = tool(
  ({ a, b }) => {
    if (b === 0) {
      return "Error: Cannot divide by zero";
    }
    return a / b;
  },
  {
    name: "divide",
    description: "Divide two numbers. Returns the result of a divided by b.",
    schema: z.object({
      a: z.number().describe("Numerator"),
      b: z.number().describe("Denominator"),
    }),
  },
);

/** All the tools, in one list: we give it to both the model and the ToolNode. */
export const tools = [multiply, add, divide];
