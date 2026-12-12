/**
 * Multi-step analysis with typed data: from a sales report to insights.
 *
 *   START → extract → analyze → END
 *
 * The first node turns a text report into numbers. The code computes
 * the average price from those numbers, and the second node asks the
 * model for a rating, insights and recommendations.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/10-output-strutturato/esempi/05-sales-analysis.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const SalesData = z
  .object({
    product: z.string(),
    revenue: z.number().describe("Revenue in USD"),
    unitsSold: z.number().int(),
    region: z.string(),
  })
  .describe("Sales data extracted from a report.");

type SalesData = z.infer<typeof SalesData>;

const SalesAnalysis = z
  .object({
    performance: z.enum(["excellent", "good", "average", "poor"]).describe("Overall performance rating"),
    keyInsights: z.array(z.string()).describe("3-5 key insights"),
    recommendations: z.array(z.string()).describe("3-5 actionable recommendations"),
  })
  .describe("Analysis of sales performance.");

type SalesAnalysis = z.infer<typeof SalesAnalysis>;

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const AnalysisState = Annotation.Root({
  rawReport: Annotation<string>,
  salesData: Annotation<SalesData>,
  /** Computed in code from salesData: no need to ask the model for arithmetic. */
  avgPricePerUnit: Annotation<number>,
  analysis: Annotation<SalesAnalysis>,
});

type State = typeof AnalysisState.State;
type Update = typeof AnalysisState.Update;

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

const dataExtractor = llm.withStructuredOutput(SalesData, { method: "jsonSchema" });
const analyzer = llm.withStructuredOutput(SalesAnalysis, { method: "jsonSchema" });

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Turn the text report into structured sales data. */
async function extractSalesData(state: State): Promise<Update> {
  console.log("[extract] Extracting data...");

  const salesData = await dataExtractor.invoke([
    new SystemMessage("Extract sales data from the report."),
    new HumanMessage(state.rawReport),
  ]);

  // revenue and unitsSold are numbers, so the division just works.
  const avgPricePerUnit = salesData.revenue / salesData.unitsSold;

  console.log(`[extract] ${salesData.product}: ${usd.format(salesData.revenue)}`);
  return { salesData, avgPricePerUnit };
}

/** Ask the model to rate the performance and suggest next steps. */
async function analyzeSales(state: State): Promise<Update> {
  console.log("[analyze] Analyzing performance...");

  const { salesData } = state;
  const prompt = `Sales Data:
- Product: ${salesData.product}
- Revenue: ${usd.format(salesData.revenue)}
- Units Sold: ${salesData.unitsSold.toLocaleString("en-US")}
- Average Price per Unit: ${usd.format(state.avgPricePerUnit)}
- Region: ${salesData.region}

Analyze this sales data and provide:
1. Performance rating (excellent/good/average/poor)
2. Key insights about the data
3. Actionable recommendations`;

  const analysis = await analyzer.invoke([
    new SystemMessage("You are a sales analyst."),
    new HumanMessage(prompt),
  ]);

  console.log(`[analyze] Performance: ${analysis.performance}`);
  return { analysis };
}

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const graph = new StateGraph(AnalysisState)
  .addNode("extract", extractSalesData)
  .addNode("analyze", analyzeSales)
  .addEdge(START, "extract")
  .addEdge("extract", "analyze")
  .addEdge("analyze", END)
  .compile();

// ---------------------------------------------------------------------------
// Run it
// ---------------------------------------------------------------------------

const result = await graph.invoke({
  rawReport: `Q4 Sales Report:
Our flagship product "CloudPro Suite" generated $1,250,000 in revenue
in the Western region. We sold 2,500 licenses this quarter.`,
});

console.log("\nSales data:", result.salesData);
console.log(`Avg price per unit: ${usd.format(result.avgPricePerUnit)}`);
console.log(`Performance: ${result.analysis.performance}`);
console.log("\nKey insights:");
for (const insight of result.analysis.keyInsights) console.log(`  - ${insight}`);
console.log("\nRecommendations:");
for (const recommendation of result.analysis.recommendations) console.log(`  - ${recommendation}`);
