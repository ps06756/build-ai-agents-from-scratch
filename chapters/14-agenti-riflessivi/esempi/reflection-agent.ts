/**
 * A reflection agent that writes TypeScript code, critiques it and improves it.
 *
 *   START → generator → reflector → [CONDITIONAL]
 *               ↑                     ├─→ improve:  generator (loop)
 *               └─────────────────────┘
 *                                     └─→ finalize: finalizer → END
 *
 * - generator: writes the first draft, or improves the current one
 *   using the latest reflection
 * - reflector: checks the code with a static tool, then asks the model
 *   for a structured review with quality scores
 * - finalizer: copies the last version of the code into finalCode
 *
 * This module only defines the agent. 02-sales-summary.ts and
 * 03-binary-search.ts import it and run it on two different tasks.
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";
import { runCodeCheck } from "./code-checker.ts";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

/** Stop after this many drafts, even if the code is not production-ready. */
export const MAX_ITERATIONS = 4;

// ---------------------------------------------------------------------------
// Step 1: The reflection schema
// ---------------------------------------------------------------------------

/** A score from 1 to 10, described for the model. */
const score = (description: string) => z.number().int().min(1).max(10).describe(description);

export const CodeReflectionSchema = z
  .object({
    correctnessScore: score("Score from 1-10 for correctness (Does it work? Any bugs?)"),
    qualityScore: score("Score from 1-10 for code quality (Readability, efficiency, best practices)"),
    completenessScore: score(
      "Score from 1-10 for completeness (Handles edge cases? Has error handling?)",
    ),
    documentationScore: score("Score from 1-10 for documentation (Comments, JSDoc, clarity)"),

    strengths: z.array(z.string()).describe("What the code does well (2-4 points)"),
    weaknesses: z.array(z.string()).describe("What needs improvement (2-4 points)"),
    specificImprovements: z
      .array(z.string())
      .describe("Concrete, actionable improvements to make (3-5 specific suggestions)"),

    isProductionReady: z
      .boolean()
      .describe("True if code meets professional standards (all scores >= 8)"),
  })
  .describe("Structured reflection on generated code.");

export type CodeReflection = z.infer<typeof CodeReflectionSchema>;

/** The overall quality score: the average of the four scores. */
export function averageScore(reflection: CodeReflection): number {
  const { correctnessScore, qualityScore, completenessScore, documentationScore } = reflection;
  return (correctnessScore + qualityScore + completenessScore + documentationScore) / 4;
}

// ---------------------------------------------------------------------------
// Step 2: The state
// ---------------------------------------------------------------------------

export const ReflectionState = Annotation.Root({
  /** The coding task, in natural language (input). */
  task: Annotation<string>,
  /** The latest version of the generated code. */
  currentCode: Annotation<string>,
  /** The latest reflection; undefined until the first review. */
  reflection: Annotation<CodeReflection | undefined>,
  /** How many drafts the generator has written so far. */
  iteration: Annotation<number>({
    reducer: (_current, update) => update,
    default: () => 0,
  }),
  /** Every reflection, in order: the reducer appends the new ones. */
  allReflections: Annotation<CodeReflection[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
  /** The code accepted by the finalizer (output). */
  finalCode: Annotation<string>,
});

type State = typeof ReflectionState.State;
type Update = typeof ReflectionState.Update;

// ---------------------------------------------------------------------------
// Step 3: The generator
// ---------------------------------------------------------------------------

/** Remove the Markdown code fence, if the model wrapped the code in one. */
function extractCode(text: string): string {
  const fenced = text.match(/```(?:typescript|ts)?\s*\n([\s\S]*?)```/);
  return (fenced?.[1] ?? text).trim();
}

function bulletList(items: string[]): string {
  return items.map((item) => `  - ${item}`).join("\n");
}

/**
 * Generate or improve the code.
 *
 * First iteration: generate from scratch.
 * Later iterations: improve the current code using the latest reflection.
 */
async function generator(state: State): Promise<Update> {
  const iteration = state.iteration + 1;
  let prompt: string;

  if (state.reflection === undefined) {
    console.log(`\n[generator] Iteration ${iteration}: writing the first draft`);

    prompt = `Generate TypeScript code for the following task:
${state.task}

Requirements:
- Write clean, readable code
- Include error handling
- Add JSDoc comments
- Use strict types, never \`any\`
- The code must be self-contained: no imports, no external libraries
- Follow TypeScript best practices

Provide only the code, no explanations.`;
  } else {
    const { reflection } = state;
    console.log(
      `\n[generator] Iteration ${iteration}: improving the code ` +
        `(score ${averageScore(reflection).toFixed(1)}/10, ` +
        `${reflection.specificImprovements.length} suggestions)`,
    );

    prompt = `Improve the following TypeScript code based on the reflection feedback.

Current code:
\`\`\`typescript
${state.currentCode}
\`\`\`

Identified weaknesses:
${bulletList(reflection.weaknesses)}

Specific improvements to make:
${bulletList(reflection.specificImprovements)}

Generate the improved version of the code. Address ALL the improvement suggestions.
Keep the code self-contained: no imports, no external libraries.
Provide only the improved code, no explanations.`;
  }

  const response = await llm.invoke([new HumanMessage(prompt)]);
  const currentCode = extractCode(response.text);

  console.log(`[generator] Generated ${currentCode.length} characters of code`);

  return { currentCode, iteration };
}

// ---------------------------------------------------------------------------
// Step 4: The reflector
// ---------------------------------------------------------------------------

/**
 * A model that answers with a CodeReflection object.
 *
 * "jsonSchema" uses Claude's native structured outputs: the answer is
 * guaranteed to be JSON that matches the schema, and Zod validates it.
 */
const reflectorLlm = llm.withStructuredOutput(CodeReflectionSchema, {
  name: "code_reflection",
  method: "jsonSchema",
});

const REVIEWER_PROMPT = `You are an expert code reviewer. Analyze TypeScript code critically and provide structured feedback.

Scoring guidelines:
- 1-3: Poor (major issues, doesn't work, unclear)
- 4-6: Acceptable (works but needs improvement)
- 7-8: Good (works well, minor improvements possible)
- 9-10: Excellent (production-ready, best practices)

Be thorough and specific in your feedback. Identify concrete improvements.`;

/** Review the current code: static checks first, then a structured critique. */
async function reflector(state: State): Promise<Update> {
  console.log(`\n[reflector] Iteration ${state.iteration}: reviewing the code`);

  // The tool compiles the code without running it.
  const checkResult = await runCodeCheck.invoke({ code: state.currentCode });
  console.log(`[reflector] Code check: ${checkResult}`);

  const reflection = await reflectorLlm.invoke([
    new SystemMessage(REVIEWER_PROMPT),
    new HumanMessage(`Review this TypeScript code:

\`\`\`typescript
${state.currentCode}
\`\`\`

Task it should accomplish:
${state.task}

Static check results (TypeScript compiler in strict mode, plus style checks):
${checkResult}

Provide detailed, structured feedback.`),
  ]);

  console.log(
    `[reflector] Scores: correctness ${reflection.correctnessScore}, ` +
      `quality ${reflection.qualityScore}, ` +
      `completeness ${reflection.completenessScore}, ` +
      `documentation ${reflection.documentationScore} ` +
      `→ average ${averageScore(reflection).toFixed(1)}/10`,
  );
  console.log(`[reflector] Production ready: ${reflection.isProductionReady ? "YES" : "NO"}`);

  // The reducer of allReflections appends this one to the history.
  return { reflection, allReflections: [reflection] };
}

// ---------------------------------------------------------------------------
// Step 5: The finalizer
// ---------------------------------------------------------------------------

function finalizer(state: State): Update {
  const finalScore = state.reflection ? averageScore(state.reflection).toFixed(1) : "n/a";
  console.log(`\n[finalizer] Final quality score: ${finalScore}/10`);

  return { finalCode: state.currentCode };
}

// ---------------------------------------------------------------------------
// Step 6: The routing function
// ---------------------------------------------------------------------------

/**
 * Decide whether to improve the code again or finalize it.
 *
 * Continue only if the code is not production-ready AND
 * the agent hasn't reached the maximum number of iterations.
 */
function shouldContinue(state: State): "improve" | "finalize" {
  if (state.reflection?.isProductionReady) {
    console.log("[should_continue] Code is production-ready: finalizing");
    return "finalize";
  }

  if (state.iteration >= MAX_ITERATIONS) {
    console.log(`[should_continue] Max iterations (${MAX_ITERATIONS}) reached: finalizing`);
    return "finalize";
  }

  console.log("[should_continue] Code needs improvement: back to the generator");
  return "improve";
}

// ---------------------------------------------------------------------------
// Step 7: The graph
// ---------------------------------------------------------------------------

export const reflectionAgent = new StateGraph(ReflectionState)
  .addNode("generator", generator)
  .addNode("reflector", reflector)
  .addNode("finalizer", finalizer)
  .addEdge(START, "generator")
  // After generating, always reflect.
  .addEdge("generator", "reflector")
  // After reflecting, decide whether to improve or finalize.
  .addConditionalEdges("reflector", shouldContinue, {
    improve: "generator", // loop back to improve
    finalize: "finalizer",
  })
  .addEdge("finalizer", END)
  .compile();
