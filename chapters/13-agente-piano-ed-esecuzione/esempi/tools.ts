/**
 * The four tools the Plan-and-Execute agent can use while executing a plan.
 *
 * The data is simulated: search_database and web_search look up a few
 * hard-coded answers, so the examples behave the same on every run.
 *
 * This module only exports code; the examples import it.
 */
import { tool } from "@langchain/core/tools";
import { evaluate, format } from "mathjs";
import { z } from "zod";

/** Search a simulated internal database. */
export const searchDatabase = tool(
  ({ query }) => {
    const database: Record<string, string> = {
      "q1 sales": "Q1 Sales: $1,200,000",
      "q2 sales": "Q2 Sales: $1,450,000",
      "q3 sales": "Q3 Sales: $1,600,000",
      "q4 sales": "Q4 Sales: $1,800,000",
      "customer count": "Total Customers: 5,420",
      "employee count": "Total Employees: 145",
      "product inventory": "Products in stock: 2,340 items across 45 categories",
    };

    const queryLower = query.toLowerCase();
    for (const [key, value] of Object.entries(database)) {
      if (queryLower.includes(key)) {
        return value;
      }
    }

    return `No data found for query: ${query}`;
  },
  {
    name: "search_database",
    description:
      "Search the internal database for information. Use this to retrieve data " +
      "such as quarterly sales (e.g. 'Q1 sales'), customer count, employee count " +
      "or product inventory.",
    schema: z.object({
      query: z.string().describe("What to search for"),
    }),
  },
);

/**
 * Evaluate a math expression with mathjs, never with eval.
 *
 * Errors come back as text, so the agent can read them and try again.
 */
export const calculate = tool(
  ({ expression }) => {
    try {
      // format() rounds to 14 significant digits, hiding floating point noise
      // (0.1 + 0.2 → 0.3), and keeps numbers below 1e15 out of exponential notation.
      return `Result: ${format(evaluate(expression), { precision: 14, upperExp: 15 })}`;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return `Calculation error: ${message}`;
    }
  },
  {
    name: "calculate",
    description:
      "Perform calculations. Use this for any mathematical operation. " +
      "Write plain numbers without thousands separators or currency symbols " +
      "(1200000, not $1,200,000) and use ^ for powers (2^10).",
    schema: z.object({
      expression: z.string().describe("Mathematical expression to evaluate, e.g. (1800000 - 1200000) / 1200000 * 100"),
    }),
  },
);

/** Search a simulated web. */
export const webSearch = tool(
  ({ query }) => {
    const results: Record<string, string> = {
      "industry average": "Industry average revenue growth is 12% year-over-year",
      "market trends": "Market trends show increasing demand in Q3 and Q4 due to holiday season",
      "competitor analysis": "Top competitors are growing at 10-15% annually",
      "best practices": "Best practices suggest focusing on customer retention for sustainable growth",
    };

    const queryLower = query.toLowerCase();
    for (const [key, value] of Object.entries(results)) {
      if (queryLower.includes(key)) {
        return value;
      }
    }

    return `Search results for '${query}': General information available, please be more specific.`;
  },
  {
    name: "web_search",
    description:
      "Search the web for external information, such as industry averages, " +
      "market trends, competitor analysis or best practices.",
    schema: z.object({
      query: z.string().describe("Search query"),
    }),
  },
);

/** Pretend to summarize some data: it only echoes the first 100 characters. */
export const createSummary = tool(
  ({ data }) =>
    `Summary created from the following data: ${data.slice(0, 100)}... ` +
    "[Summary would include key insights and trends]",
  {
    name: "create_summary",
    description: "Create a summary from the provided data.",
    schema: z.object({
      data: z.string().describe("Data to summarize"),
    }),
  },
);

/**
 * The tool names, as a Zod enum.
 *
 * The plan schema uses it, so the planner can only pick a tool that exists.
 */
export const ToolName = z.enum(["search_database", "calculate", "web_search", "create_summary"]);
export type ToolName = z.infer<typeof ToolName>;

/**
 * Look up a tool by name.
 *
 * The Record type makes TypeScript check that every name in ToolName
 * has a tool, and that there are no extra entries.
 */
export const toolsByName = {
  search_database: searchDatabase,
  calculate,
  web_search: webSearch,
  create_summary: createSummary,
} satisfies Record<ToolName, unknown>;
