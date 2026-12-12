/**
 * The class behind tool(): DynamicStructuredTool.
 *
 * tool() is a shortcut that returns a DynamicStructuredTool.
 * Here we build the same trip cost tool with the class constructor
 * and check that the two versions behave the same way.
 *
 * Run with:
 *   npx tsx chapters/05-tool-calling-di-base/esempi/02-dynamic-structured-tool.ts
 */
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { calculateTripCost, tripCostCalculator } from "./tools.ts";

// The tool created with tool() in tools.ts is a DynamicStructuredTool.
console.log(
  "tripCostCalculator is a DynamicStructuredTool:",
  tripCostCalculator instanceof DynamicStructuredTool,
);

// The same tool, built with the constructor. Compared with tool():
// - the function goes in the `func` field and must return a Promise
// - the description is required
const tripCostCalculatorFromClass = new DynamicStructuredTool({
  name: "trip_cost_calculator",
  description:
    "Calculate the total cost of a trip, including flight and hotel expenses. " +
    "Useful for budgeting travel plans.",
  schema: z.object({
    flightCost: z.number().describe("Round-trip flight cost, in dollars"),
    hotelCostPerNight: z.number().describe("Hotel cost per night, in dollars"),
    numNights: z.number().int().describe("Number of nights at the hotel"),
  }),
  func: async ({ flightCost, hotelCostPerNight, numNights }) =>
    calculateTripCost(flightCost, hotelCostPerNight, numNights),
});

const input = { flightCost: 450, hotelCostPerNight: 120, numNights: 3 };

console.log("\nWith tool():", await tripCostCalculator.invoke(input));
console.log("With new DynamicStructuredTool():", await tripCostCalculatorFromClass.invoke(input));
