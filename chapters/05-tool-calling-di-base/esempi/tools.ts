/**
 * Shared tools for this chapter: two calculator tools, a weather tool
 * and a trip cost calculator. The other examples import them.
 *
 * Every tool is created with tool() from @langchain/core/tools:
 * a function plus a name, a description and a Zod schema.
 * Nothing is inferred from TypeScript types or comments: the name,
 * the description and the schema (with its .describe() texts)
 * are all the model will see.
 *
 * This module only exports code: it runs nothing when imported.
 */
import { tool } from "@langchain/core/tools";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Calculator tools
// ---------------------------------------------------------------------------

export const addNumbers = tool(({ a, b }) => a + b, {
  name: "add_numbers",
  description: "Add two numbers together and return their sum.",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

export const multiplyNumbers = tool(({ a, b }) => a * b, {
  name: "multiply_numbers",
  description: "Multiply two numbers together and return their product.",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

// ---------------------------------------------------------------------------
// Weather tool
// ---------------------------------------------------------------------------

export const getWeather = tool(
  ({ city }) => {
    // In a real application, this would call a weather API.
    // For this demo, we return mock data.
    return `The weather in ${city} is sunny with a temperature of 72°F`;
  },
  {
    name: "get_weather",
    description: "Get the current weather for a city.",
    schema: z.object({
      city: z.string().describe("Name of the city to get the weather for"),
    }),
  },
);

// ---------------------------------------------------------------------------
// Trip cost calculator: wrapping a function that already exists
// ---------------------------------------------------------------------------

/**
 * An ordinary function, with positional parameters.
 * Imagine it comes from another module that you can't change.
 */
export function calculateTripCost(
  flightCost: number,
  hotelCostPerNight: number,
  numNights: number,
): number {
  return flightCost + hotelCostPerNight * numNights;
}

/**
 * A tool always receives a single object, validated by its schema.
 * To reuse calculateTripCost, the tool function unpacks that object
 * and passes the values in the right order.
 */
export const tripCostCalculator = tool(
  ({ flightCost, hotelCostPerNight, numNights }) =>
    calculateTripCost(flightCost, hotelCostPerNight, numNights),
  {
    name: "trip_cost_calculator",
    description:
      "Calculate the total cost of a trip, including flight and hotel expenses. " +
      "Useful for budgeting travel plans.",
    schema: z.object({
      flightCost: z.number().describe("Round-trip flight cost, in dollars"),
      hotelCostPerNight: z.number().describe("Hotel cost per night, in dollars"),
      numNights: z.number().int().describe("Number of nights at the hotel"),
    }),
  },
);

/** All the tools above, ready to be bound to a model. */
export const tools = [addNumbers, multiplyNumbers, getWeather, tripCostCalculator];
