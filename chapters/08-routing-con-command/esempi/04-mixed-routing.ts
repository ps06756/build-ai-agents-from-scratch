/**
 * Mixing Command and conditional edges in the same graph.
 *
 *   START → detect_type → [COMMAND]
 *                            ├─→ process_text  ─┐
 *                            └─→ process_image ─┤
 *                                               ▼
 *                                   [CONDITIONAL: routeByQuality]
 *                                      ├─→ publish         → END
 *                                      └─→ request_changes → END
 *
 * - detect_type uses Command: the decision belongs to the node itself.
 * - process_text and process_image share the same routing function,
 *   so a conditional edge lets us write that logic once.
 *
 * Run with:
 *   npx tsx chapters/08-routing-con-command/esempi/04-mixed-routing.ts
 */
import { Annotation, Command, END, START, StateGraph } from "@langchain/langgraph";

const SubmissionState = Annotation.Root({
  /** The submitted content: plain text or an image file name (input). */
  submission: Annotation<string>,
  /** Quality score from 0 to 10, set by the processing nodes. */
  qualityScore: Annotation<number>,
  /** Final outcome (output). */
  outcome: Annotation<string>,
});

type State = typeof SubmissionState.State;
type Update = typeof SubmissionState.Update;

// ---------------------------------------------------------------------------
// Routing with Command: the node decides where to go
// ---------------------------------------------------------------------------

/** Send images and text to different processing nodes. */
function detectType(state: State): Command<unknown, Update, "process_text" | "process_image"> {
  const isImage = /\.(png|jpe?g|gif)$/i.test(state.submission);
  console.log(`[detect_type] Detected ${isImage ? "an image" : "text"}`);

  return new Command({ goto: isImage ? "process_image" : "process_text" });
}

/** Score text by length: longer posts score higher, up to 10. */
function processText(state: State): Update {
  const qualityScore = Math.min(10, Math.floor(state.submission.length / 10));
  console.log(`[process_text] Quality score: ${qualityScore}`);
  return { qualityScore };
}

/** Score images by format: PNG is preferred. */
function processImage(state: State): Update {
  const qualityScore = state.submission.toLowerCase().endsWith(".png") ? 8 : 4;
  console.log(`[process_image] Quality score: ${qualityScore}`);
  return { qualityScore };
}

// ---------------------------------------------------------------------------
// Routing with a conditional edge: one function shared by two nodes
// ---------------------------------------------------------------------------

/** Decide what to do with the processed submission, whatever its type. */
function routeByQuality(state: State): "publish" | "request_changes" {
  return state.qualityScore >= 6 ? "publish" : "request_changes";
}

function publish(state: State): Update {
  console.log("[publish] Submission published");
  return { outcome: `Published (score ${state.qualityScore}/10)` };
}

function requestChanges(state: State): Update {
  console.log("[request_changes] Asking the author for changes");
  return { outcome: `Changes requested (score ${state.qualityScore}/10)` };
}

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const graph = new StateGraph(SubmissionState)
  .addNode("detect_type", detectType, { ends: ["process_text", "process_image"] })
  .addNode("process_text", processText)
  .addNode("process_image", processImage)
  .addNode("publish", publish)
  .addNode("request_changes", requestChanges)
  .addEdge(START, "detect_type")
  // The same routing function after two different nodes.
  .addConditionalEdges("process_text", routeByQuality, ["publish", "request_changes"])
  .addConditionalEdges("process_image", routeByQuality, ["publish", "request_changes"])
  .addEdge("publish", END)
  .addEdge("request_changes", END)
  .compile();

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

const submissions = [
  "A detailed guide to routing in LangGraph.js, with examples for every pattern.",
  "Nice!",
  "holiday-photo.png",
  "scan.jpg",
];

for (const submission of submissions) {
  console.log("=".repeat(60));
  console.log(`Submission: ${submission}`);
  console.log("=".repeat(60));

  const result = await graph.invoke({ submission });

  console.log(`\nOutcome: ${result.outcome}\n`);
}
