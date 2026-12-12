/**
 * A Plan-and-Execute agent: plan the whole task first, then execute the plan
 * one step at a time, then combine the results into a final answer.
 *
 *   START → planner → [CONDITIONAL]
 *                        ├─→ executor → [CONDITIONAL]
 *                        │                ├─→ executor (next step)
 *                        │                └─→ finalizer
 *                        └─→ finalizer → END
 *
 * This module only exports code; 02-run-agent.ts runs it.
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";
import { ToolName, toolsByName } from "./tools.ts";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// Step 1: The plan schema
// ---------------------------------------------------------------------------

const Step = z
  .object({
    stepNumber: z.number().describe("Step number in sequence (1, 2, 3...)"),
    description: z.string().describe("What to do in this step"),
    toolNeeded: ToolName.nullable().describe("Tool to use for this step, or null if no tool is needed"),
  })
  .describe("A single step in the execution plan");

export const ExecutionPlan = z
  .object({
    task: z.string().describe("The original task to accomplish"),
    steps: z.array(Step).describe("Ordered list of steps to execute"),
  })
  .describe("A complete execution plan for a task");

export type ExecutionPlan = z.infer<typeof ExecutionPlan>;

// ---------------------------------------------------------------------------
// Step 2: The state
// ---------------------------------------------------------------------------

export const PlanExecuteState = Annotation.Root({
  /** The user's task (input). */
  task: Annotation<string>,
  /** The plan, written by the planner. */
  plan: Annotation<ExecutionPlan>,
  /** Index of the next step to execute (0-based). */
  currentStep: Annotation<number>,
  /** One result per executed step, in order. */
  stepResults: Annotation<string[]>,
  /** The final answer, written by the finalizer (output). */
  finalAnswer: Annotation<string>,
});

type State = typeof PlanExecuteState.State;
type Update = typeof PlanExecuteState.Update;

// ---------------------------------------------------------------------------
// Step 3: The planner node (phase 1: planning)
// ---------------------------------------------------------------------------

// method "jsonSchema" uses Anthropic's native structured output. The default
// method relies on forced tool calling, which models with thinking always on
// don't support.
const plannerLlm = llm.withStructuredOutput(ExecutionPlan, { method: "jsonSchema" });

const toolList = Object.values(toolsByName)
  .map((t) => `- ${t.name}: ${t.description}`)
  .join("\n");

async function planner(state: State): Promise<Update> {
  console.log("\n[planner] Creating execution plan...");

  const plan = await plannerLlm.invoke([
    new SystemMessage(
      `You are an expert task planner. Create a detailed, step-by-step plan to accomplish the given task.

Available tools:
${toolList}

Create a plan with clear, specific steps. Each step should:
1. Be actionable
2. Specify which tool to use (if any)
3. Build on previous steps
4. Lead toward completing the task

Keep the plan focused and efficient - no unnecessary steps.`,
    ),
    new HumanMessage(`Create a plan for this task: ${state.task}`),
  ]);

  console.log(`[planner] Plan with ${plan.steps.length} steps:`);
  for (const step of plan.steps) {
    const toolInfo = step.toolNeeded ? ` [Tool: ${step.toolNeeded}]` : "";
    console.log(`  ${step.stepNumber}. ${step.description}${toolInfo}`);
  }

  return { plan, currentStep: 0, stepResults: [] };
}

// ---------------------------------------------------------------------------
// Step 4: The executor node (phase 2: execution, one step per call)
// ---------------------------------------------------------------------------

function formatResults(plan: ExecutionPlan, stepResults: string[]): string {
  if (stepResults.length === 0) {
    return "None yet";
  }
  return stepResults
    .map((result, i) => `Step ${i + 1} - ${plan.steps[i]?.description}: ${result}`)
    .join("\n");
}

async function executor(state: State): Promise<Update> {
  const { plan, currentStep, stepResults } = state;
  const step = plan.steps[currentStep];
  if (step === undefined) {
    throw new Error(`The plan has no step at index ${currentStep}`);
  }

  console.log(`\n[executor] Step ${currentStep + 1}/${plan.steps.length}: ${step.description}`);

  let result: string;

  if (step.toolNeeded !== null) {
    // The record holds four different tool types; the shared interface lets
    // us call any of them. The tool validates its arguments at runtime.
    const selectedTool: StructuredToolInterface = toolsByName[step.toolNeeded];

    // Ask the LLM for the tool's arguments, shaped by the tool's own schema.
    const argsLlm = llm.withStructuredOutput(selectedTool.schema, { method: "jsonSchema" });
    const args: Record<string, unknown> = await argsLlm.invoke([
      new HumanMessage(
        `Task: ${plan.task}
Step to execute: ${step.description}
Tool to use: ${selectedTool.name} - ${selectedTool.description}
Previous results:
${formatResults(plan, stepResults)}

Provide the arguments for the ${selectedTool.name} tool.`,
      ),
    ]);
    console.log(`[executor] Calling ${selectedTool.name} with ${JSON.stringify(args)}`);

    const output: unknown = await selectedTool.invoke(args);
    result = String(output);
  } else {
    // No tool: the LLM completes the step by reasoning on previous results.
    console.log("[executor] No tool needed, using LLM reasoning");

    const response = await llm.invoke([
      new HumanMessage(
        `Task: ${plan.task}
Current step: ${step.description}
Previous results:
${formatResults(plan, stepResults)}

Complete this step and provide the result.`,
      ),
    ]);
    result = response.text;
  }

  console.log(`[executor] Result: ${result}`);

  // Store the result and move to the next step.
  return {
    stepResults: [...stepResults, result],
    currentStep: currentStep + 1,
  };
}

// ---------------------------------------------------------------------------
// Step 5: The finalizer node (phase 3: combine the results)
// ---------------------------------------------------------------------------

async function finalizer(state: State): Promise<Update> {
  console.log("\n[finalizer] Creating final answer...");

  const response = await llm.invoke([
    new HumanMessage(
      `Original task: ${state.plan.task}

Execution results:
${formatResults(state.plan, state.stepResults)}

Based on these results, provide a comprehensive final answer to the original task.`,
    ),
  ]);

  return { finalAnswer: response.text };
}

// ---------------------------------------------------------------------------
// Step 6: The routing function
// ---------------------------------------------------------------------------

/** Execute the next step if there is one, otherwise finalize. */
function shouldContinue(state: State): "executor" | "finalizer" {
  if (state.currentStep < state.plan.steps.length) {
    return "executor";
  }
  console.log("\n[router] All steps complete, moving to finalization");
  return "finalizer";
}

// ---------------------------------------------------------------------------
// Step 7: The graph
// ---------------------------------------------------------------------------

export const planExecuteAgent = new StateGraph(PlanExecuteState)
  .addNode("planner", planner)
  .addNode("executor", executor)
  .addNode("finalizer", finalizer)
  .addEdge(START, "planner")
  // The same question after planning and after every step: any steps left?
  // An empty plan goes straight to the finalizer.
  .addConditionalEdges("planner", shouldContinue, ["executor", "finalizer"])
  .addConditionalEdges("executor", shouldContinue, ["executor", "finalizer"])
  .addEdge("finalizer", END)
  .compile();
