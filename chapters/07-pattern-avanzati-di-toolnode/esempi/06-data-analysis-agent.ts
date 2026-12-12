/**
 * Pattern 3: a data analysis agent that chains several tool calls.
 *
 *   START → chatbot → [CONDITIONAL]
 *                       ├─→ tools → chatbot (loop)
 *                       └─→ END
 *
 * The task needs several steps (load the data, group it, draw a chart): the
 * model calls one tool, reads the result and decides the next call. The
 * tools return mock data.
 *
 * Requires an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/07-pattern-avanzati-di-toolnode/esempi/06-data-analysis-agent.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { z } from "zod";

type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;

// ---------------------------------------------------------------------------
// Data analysis tools (mock implementations)
// ---------------------------------------------------------------------------

const loadCsvData = tool(
  ({ filepath }) => {
    console.log(`[load_csv_data] Loading: ${filepath}`);
    return `Loaded data with 100 rows and 5 columns:
- name: customer names
- age: customer ages (range: 18-75)
- purchase_amount: purchase amounts (range: $10-$500)
- category: product categories (Electronics, Clothing, Books)
- date: purchase dates (2024-01-01 to 2024-12-31)`;
  },
  {
    name: "load_csv_data",
    description: "Load data from a CSV file.",
    schema: z.object({ filepath: z.string().describe("Path to the CSV file") }),
  },
);

const calculateStatistics = tool(
  ({ column }) => {
    console.log(`[calculate_statistics] Analyzing column: ${column}`);
    return `Statistics for '${column}':
- Mean: 45.2
- Median: 42.0
- Std Dev: 12.3
- Min: 18
- Max: 75`;
  },
  {
    name: "calculate_statistics",
    description: "Calculate basic statistics for a column.",
    schema: z.object({ column: z.string().describe("Column name to analyze") }),
  },
);

const groupByCategory = tool(
  ({ categoryColumn, valueColumn, aggregation }) => {
    console.log(`[group_by_category] Grouping by ${categoryColumn}, aggregating ${valueColumn} using ${aggregation}`);
    return `Results grouped by ${categoryColumn} (${aggregation} of ${valueColumn}):
- Electronics: $245.50
- Clothing: $125.30
- Books: $45.20`;
  },
  {
    name: "group_by_category",
    description: "Group data by category and aggregate the values of another column.",
    schema: z.object({
      categoryColumn: z.string().describe("Column to group by"),
      valueColumn: z.string().describe("Column to aggregate"),
      aggregation: z.enum(["mean", "sum", "count"]).default("mean").describe("Aggregation method"),
    }),
  },
);

const createVisualization = tool(
  ({ chartType, xColumn, yColumn }) => {
    console.log(`[create_visualization] Creating ${chartType} chart: ${xColumn} vs ${yColumn}`);
    return `Created ${chartType} chart showing ${xColumn} vs ${yColumn}.
Chart saved to: /tmp/visualization_${chartType}.png
Key insights:
- Strong positive correlation between variables
- Outliers detected in Electronics category
- Seasonal pattern visible in data`;
  },
  {
    name: "create_visualization",
    description: "Create a data visualization.",
    schema: z.object({
      chartType: z.enum(["bar", "line", "scatter"]).describe("Type of chart"),
      xColumn: z.string().describe("Column for the X axis"),
      yColumn: z.string().describe("Column for the Y axis"),
    }),
  },
);

const analysisTools = [loadCsvData, calculateStatistics, groupByCategory, createVisualization];

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
const llmWithTools = llm.bindTools(analysisTools);

async function chatbot(state: State): Promise<Update> {
  return { messages: [await llmWithTools.invoke(state.messages)] };
}

const analysisAgent = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  .addNode("tools", new ToolNode(analysisTools))
  .addEdge(START, "chatbot")
  .addConditionalEdges("chatbot", toolsCondition, ["tools", END])
  .addEdge("tools", "chatbot")
  .compile();

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

const result = await analysisAgent.invoke({
  messages: [
    new HumanMessage(
      "Load the sales data from 'sales_2024.csv', then analyze the purchase amounts by category " +
        "and create a bar chart showing the results.",
    ),
  ],
});

console.log("\nAgent's analysis:");
console.log(result.messages.at(-1)?.text);
