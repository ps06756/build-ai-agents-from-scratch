/**
 * A tool with its own state: a class that extends StructuredTool.
 *
 * The class declares name, description and schema as properties,
 * and implements _call(). Since it is a normal class, it can also
 * keep state between calls (here, a search counter) and receive
 * dependencies in its constructor.
 *
 * Run with:
 *   npx tsx chapters/05-tool-calling-di-base/esempi/03-tool-class.ts
 */
import { StructuredTool } from "@langchain/core/tools";
import { z } from "zod";

const searchSchema = z.object({
  query: z.string().describe("The search query"),
  maxResults: z.number().int().min(1).default(5).describe("Maximum number of results to return"),
});

class WebSearchTool extends StructuredTool {
  name = "web_search";
  description =
    "Search the web for information. Use this when you need current information or facts.";
  schema = searchSchema;

  /** State kept between calls. */
  searchCount = 0;

  /**
   * Run the search. invoke() validates the input against the schema
   * and then calls this method with the parsed values (defaults included).
   */
  protected async _call({ query, maxResults }: z.infer<typeof searchSchema>): Promise<string> {
    this.searchCount += 1;

    // In a real implementation, this would call a search API.
    // For this demo, we return at most 3 mock results.
    const results = Array.from(
      { length: Math.min(maxResults, 3) },
      (_, i) => `Result ${i + 1} for '${query}'`,
    );

    return `Found ${results.length} results (search #${this.searchCount}):\n${results.join("\n")}`;
  }
}

const searchTool = new WebSearchTool();

console.log(await searchTool.invoke({ query: "best restaurants in Paris", maxResults: 2 }));
console.log();
// maxResults is omitted: the schema fills in the default value, 5.
console.log(await searchTool.invoke({ query: "weather in Tokyo" }));
