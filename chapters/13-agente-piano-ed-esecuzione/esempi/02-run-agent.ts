/**
 * Run the Plan-and-Execute agent on three tasks, then look at the plan
 * and the step results of the last one.
 *
 * Needs an Anthropic API key in .env. Run with:
 *   npx tsx --env-file=.env chapters/13-agente-piano-ed-esecuzione/esempi/02-run-agent.ts
 */
import { PlanExecuteState, planExecuteAgent } from "./plan-execute-agent.ts";

const tasks = [
  {
    title: "Example 1: Sales analysis",
    task: "Analyze our quarterly sales data and calculate the total annual revenue and growth rate from Q1 to Q4",
  },
  {
    title: "Example 2: Competitive analysis",
    task: "Find our Q4 sales, research industry average growth, and compare our performance",
  },
  {
    title: "Example 3: Comprehensive report",
    task:
      "Create a comprehensive business summary: get our sales data for all quarters, " +
      "calculate year-over-year growth, compare with industry trends, and create an executive summary",
  },
];

let lastResult: typeof PlanExecuteState.State | undefined;

for (const { title, task } of tasks) {
  console.log("\n" + "#".repeat(70));
  console.log(`# ${title}`);
  console.log("#".repeat(70));
  console.log(`Task: ${task}`);

  // The planner fills in plan, currentStep and stepResults: the task is enough.
  lastResult = await planExecuteAgent.invoke({ task });

  console.log("\n" + "=".repeat(70));
  console.log("FINAL ANSWER:");
  console.log("=".repeat(70));
  console.log(lastResult.finalAnswer);
}

// ---------------------------------------------------------------------------
// Examine the plan structure of the last task
// ---------------------------------------------------------------------------

if (lastResult !== undefined) {
  const { plan, stepResults } = lastResult;

  console.log("\n" + "=".repeat(70));
  console.log("Generated plan structure");
  console.log("=".repeat(70));
  console.log(`Task: ${plan.task}`);
  console.log(`Number of steps: ${plan.steps.length}`);

  plan.steps.forEach((step, i) => {
    console.log(`\nStep ${step.stepNumber}: ${step.description}`);
    console.log(`  Tool:   ${step.toolNeeded ?? "LLM reasoning only"}`);
    console.log(`  Result: ${stepResults[i]}`);
  });
}
