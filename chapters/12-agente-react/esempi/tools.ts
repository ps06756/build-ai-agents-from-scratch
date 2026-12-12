/**
 * The three tools of the ReAct agent: calculator, web_search and get_weather.
 *
 * This module only exports the tools; it runs nothing when imported.
 * web_search and get_weather return mock data, so you can try the agent
 * without signing up for other services.
 *
 * To call the tools directly, without a model, run:
 *   npx tsx chapters/12-agente-react/esempi/01-test-tools.ts
 */
import { tool } from "@langchain/core/tools";
import { evaluate, format } from "mathjs";
import { z } from "zod";

/**
 * Evaluate a math expression with mathjs.
 *
 * mathjs parses the expression itself and only understands math: it never
 * runs JavaScript code. When the expression is invalid, the tool returns the
 * error as text, so the agent reads it and can retry with a fixed expression.
 */
export const calculator = tool(
  ({ expression }) => {
    try {
      const result: unknown = evaluate(expression);
      // precision: 14 hides floating-point noise such as 0.30000000000000004;
      // upperExp: 15 prints 4400000 instead of 4.4e+6.
      return `Result: ${format(result, { precision: 14, upperExp: 15 })}`;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return `Error: ${message}. Fix the expression and try again.`;
    }
  },
  {
    name: "calculator",
    description:
      "Evaluate a mathematical expression. Use this for any calculation. " +
      "Supports + - * / and parentheses, functions such as sqrt(x) and round(x, n), " +
      "and ^ for powers (write 2 ^ 10, not 2 ** 10).",
    schema: z.object({
      expression: z
        .string()
        .describe('A mathematical expression to evaluate, e.g. "25 * 4 + 10"'),
    }),
  },
);

/** Mock search results. In production you would call a real search API. */
const mockSearchResults: Record<string, string> = {
  "paris population":
    "Paris has a population of approximately 2.2 million people in the city proper, " +
    "and over 12 million in the metropolitan area.",
  "eiffel tower height":
    "The Eiffel Tower is 330 meters (1,083 feet) tall, including its antennas.",
  "python programming":
    "Python is a high-level, interpreted programming language created by Guido van Rossum in 1991. " +
    "It's known for its simplicity and readability.",
  "france gdp":
    "France's GDP is approximately $2.8 trillion USD, making it the 7th largest economy in the world.",
  "speed of light":
    "The speed of light in vacuum is exactly 299,792,458 meters per second (approximately 300,000 km/s).",
};

/** Search the web for information (mock). */
export const webSearch = tool(
  ({ query }) => {
    const queryLower = query.toLowerCase();
    for (const [key, result] of Object.entries(mockSearchResults)) {
      if (queryLower.includes(key)) {
        return result;
      }
    }
    return `Search results for '${query}': no relevant information found in the knowledge base.`;
  },
  {
    name: "web_search",
    description:
      "Search the web for information. Use this to find current information, facts, or data.",
    schema: z.object({
      query: z.string().describe("The search query"),
    }),
  },
);

/** Mock weather data. In production you would call a real weather API. */
const mockWeatherData: Record<string, string> = {
  paris: "Paris: 18°C (64°F), Partly cloudy with light winds from the west.",
  london: "London: 15°C (59°F), Overcast with a chance of rain.",
  "new york": "New York: 22°C (72°F), Sunny and clear.",
  tokyo: "Tokyo: 25°C (77°F), Humid with occasional showers.",
  sydney: "Sydney: 20°C (68°F), Clear skies and warm.",
};

/** Get the current weather for a location (mock). */
export const getWeather = tool(
  ({ location }) => {
    const locationLower = location.toLowerCase();
    for (const [city, weather] of Object.entries(mockWeatherData)) {
      if (locationLower.includes(city)) {
        return weather;
      }
    }
    return `Weather data for ${location}: Temperature 20°C, conditions vary by season.`;
  },
  {
    name: "get_weather",
    description: "Get current weather information for a location.",
    schema: z.object({
      location: z.string().describe("The city or location to get weather for"),
    }),
  },
);

export const tools = [calculator, webSearch, getWeather];
