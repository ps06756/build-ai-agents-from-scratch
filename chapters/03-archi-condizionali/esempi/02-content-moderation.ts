/**
 * Multi-way routing: a content moderation system with 3 paths.
 *
 *   START → check_content → [CONDITIONAL]
 *                              ├─→ approve_content → END
 *                              ├─→ flag_for_review → END
 *                              └─→ reject_content  → END
 *
 * Run with:
 *   npx tsx chapters/03-archi-condizionali/esempi/02-content-moderation.ts
 */
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

const ContentState = Annotation.Root({
  content: Annotation<string>,
  moderationResult: Annotation<"approved" | "flagged" | "rejected">,
  finalMessage: Annotation<string>,
});

type State = typeof ContentState.State;
type Update = typeof ContentState.Update;

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

/**
 * Check content for policy violations.
 *
 * In a real application you might use an LLM or a moderation API.
 */
function checkContent(state: State): Update {
  const content = state.content.toLowerCase();
  const bannedWords = ["spam", "scam", "fraud"];

  let moderationResult: State["moderationResult"];
  if (bannedWords.some((word) => content.includes(word))) {
    // Explicit violation
    moderationResult = "rejected";
  } else if (content.includes("buy now") || content.includes("click here")) {
    // Borderline content
    moderationResult = "flagged";
  } else {
    moderationResult = "approved";
  }

  console.log(`[check_content] Moderation result: ${moderationResult.toUpperCase()}`);
  return { moderationResult };
}

function approveContent(_state: State): Update {
  console.log("[approve_content] Content approved and published");
  return { finalMessage: "✅ Your content has been approved and published!" };
}

function flagForReview(_state: State): Update {
  console.log("[flag_for_review] Content flagged for manual review");
  return { finalMessage: "⚠️ Your content has been flagged for manual review by our team." };
}

function rejectContent(_state: State): Update {
  console.log("[reject_content] Content rejected");
  return { finalMessage: "❌ Your content violates our policies and cannot be published." };
}

// ---------------------------------------------------------------------------
// Routing function with 3 possible paths
// ---------------------------------------------------------------------------

function routeContent(state: State): "approve_content" | "flag_for_review" | "reject_content" {
  console.log(`[route_content] Routing to: ${state.moderationResult} handler`);

  switch (state.moderationResult) {
    case "approved":
      return "approve_content";
    case "flagged":
      return "flag_for_review";
    case "rejected":
      return "reject_content";
  }
}

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const moderationGraph = new StateGraph(ContentState)
  .addNode("check_content", checkContent)
  .addNode("approve_content", approveContent)
  .addNode("flag_for_review", flagForReview)
  .addNode("reject_content", rejectContent)
  .addEdge(START, "check_content")
  // When each return value is already the node name, the path map
  // can be a plain list of the possible target nodes.
  .addConditionalEdges("check_content", routeContent, [
    "approve_content",
    "flag_for_review",
    "reject_content",
  ])
  // All paths lead to END.
  .addEdge("approve_content", END)
  .addEdge("flag_for_review", END)
  .addEdge("reject_content", END)
  .compile();

// ---------------------------------------------------------------------------
// Test all three paths
// ---------------------------------------------------------------------------

const tests = [
  {
    title: "Test 1: Clean content (should be approved)",
    content: "Check out my new blog post about TypeScript programming!",
  },
  {
    title: "Test 2: Borderline content (should be flagged)",
    content: "Amazing deal! Click here to buy now and save 50%!",
  },
  {
    title: "Test 3: Violating content (should be rejected)",
    content: "This is a spam message promoting a scam!",
  },
];

for (const { title, content } of tests) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));

  const result = await moderationGraph.invoke({ content });

  console.log(`\nResult: ${result.finalMessage}\n`);
}
