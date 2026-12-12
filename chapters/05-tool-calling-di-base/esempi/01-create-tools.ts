/**
 * Inspect the tools created with tool() and call them directly.
 *
 * For each tool, print what the model will see: name, description
 * and the JSON Schema generated from the Zod schema. Then invoke
 * each tool by hand, with no model involved.
 *
 * Run with:
 *   npx tsx chapters/05-tool-calling-di-base/esempi/01-create-tools.ts
 */
import { toJsonSchema } from "@langchain/core/utils/json_schema";
import { addNumbers, getWeather, multiplyNumbers, tripCostCalculator } from "./tools.ts";

// ---------------------------------------------------------------------------
// What the model sees
// ---------------------------------------------------------------------------

// ChatAnthropic converts the Zod schema with this same toJsonSchema()
// function before sending the tool to the API.
console.log("Tool name:", addNumbers.name);
console.log("Tool description:", addNumbers.description);
console.log("Tool input schema:");
console.log(JSON.stringify(toJsonSchema(addNumbers.schema), null, 2));

// ---------------------------------------------------------------------------
// Calling the tools directly
// ---------------------------------------------------------------------------

// invoke() validates the input against the schema, then calls the function.
// It is asynchronous, even when the function is not.
console.log("\n5 + 3 =", await addNumbers.invoke({ a: 5, b: 3 }));
console.log("4.5 * 2 =", await multiplyNumbers.invoke({ a: 4.5, b: 2 }));
console.log(await getWeather.invoke({ city: "San Francisco" }));

const total = await tripCostCalculator.invoke({
  flightCost: 450,
  hotelCostPerNight: 120,
  numNights: 3,
});
console.log(`Total trip cost: $${total}`);
