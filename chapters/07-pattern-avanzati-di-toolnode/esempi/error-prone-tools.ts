/**
 * Two tools that can fail, shared by the error-handling examples.
 *
 * - divide_numbers throws when the denominator is 0
 * - fetch_data throws when the source is "unavailable"
 *
 * This module only exports the tools: it runs nothing when imported.
 */
import { tool } from "@langchain/core/tools";
import { z } from "zod";

/** A custom error class: its `name` tells the agent what kind of failure happened. */
class ConnectionError extends Error {
  override name = "ConnectionError";
}

export const divideNumbers = tool(
  ({ a, b }) => {
    if (b === 0) {
      throw new Error("Cannot divide by zero!");
    }
    return a / b;
  },
  {
    name: "divide_numbers",
    description: "Divide two numbers.",
    schema: z.object({
      a: z.number().describe("Numerator"),
      b: z.number().describe("Denominator"),
    }),
  },
);

export const fetchData = tool(
  ({ source }) => {
    // Simulate a network failure
    if (source === "unavailable") {
      throw new ConnectionError(`Failed to connect to ${source}`);
    }
    return `Data from ${source}: [sample data]`;
  },
  {
    name: "fetch_data",
    description: "Fetch data from a source.",
    schema: z.object({
      source: z.string().describe("Data source name"),
    }),
  },
);

export const errorProneTools = [divideNumbers, fetchData];
