/**
 * Routing with Command: a content moderation system with 3 paths.
 *
 *   START → check_content → [COMMAND]
 *                              ├─→ approve_content → END
 *                              ├─→ review_content  → END
 *                              └─→ reject_content  → END
 *
 * Same scenario as the conditional edges example in Chapter 3, but here
 * check_content decides the next node itself: there is no routing function.
 *
 * Run with:
 *   npx tsx chapters/08-routing-con-command/esempi/01-content-moderation.ts
 */
import { Annotation, Command, END, START, StateGraph } from "@langchain/langgraph";

const ContentState = Annotation.Root({
  /** The content to moderate (input). */
  content: Annotation<string>,
  /** Moderation decision, set by check_content. */
  decision: Annotation<"approved" | "needs_review" | "rejected">,
  /** Final message for the author (output). */
  message: Annotation<string>,
});

type State = typeof ContentState.State;
type Update = typeof ContentState.Update;

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

/** The nodes check_content can route to. */
type ModerationRoute = "approve_content" | "review_content" | "reject_content";

/**
 * Check the content and route it with a Command.
 *
 * Instead of returning only a state update, the node returns a Command
 * with both the update and the name of the next node.
 * The return type lists every valid destination, so TypeScript rejects a typo.
 */
function checkContent(state: State): Command<unknown, Update, ModerationRoute> {
  const content = state.content.toLowerCase();
  const bannedWords = ["spam", "scam", "fraud"];

  if (bannedWords.some((word) => content.includes(word))) {
    console.log("[check_content] Content violates policy → reject_content");
    return new Command({ goto: "reject_content", update: { decision: "rejected" } });
  }

  if (content.includes("buy now") || content.includes("click here")) {
    console.log("[check_content] Content needs review → review_content");
    return new Command({ goto: "review_content", update: { decision: "needs_review" } });
  }

  console.log("[check_content] Content is clean → approve_content");
  return new Command({ goto: "approve_content", update: { decision: "approved" } });
}

function approveContent(_state: State): Update {
  console.log("[approve_content] Content approved");
  return { message: "✅ Your content has been approved and published!" };
}

function reviewContent(_state: State): Update {
  console.log("[review_content] Content flagged for manual review");
  return { message: "⚠️ Your content has been flagged for manual review." };
}

function rejectContent(_state: State): Update {
  console.log("[reject_content] Content rejected");
  return { message: "❌ Your content violates our policies and cannot be published." };
}

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const graph = new StateGraph(ContentState)
  // `ends` declares where the Command may go. Without it, compile() throws
  // because the three target nodes look unreachable.
  .addNode("check_content", checkContent, {
    ends: ["approve_content", "review_content", "reject_content"],
  })
  .addNode("approve_content", approveContent)
  .addNode("review_content", reviewContent)
  .addNode("reject_content", rejectContent)
  .addEdge(START, "check_content")
  // No conditional edge and no edge out of check_content: the Command routes.
  .addEdge("approve_content", END)
  .addEdge("review_content", END)
  .addEdge("reject_content", END)
  .compile();

// ---------------------------------------------------------------------------
// Test all three paths
// ---------------------------------------------------------------------------

const tests = [
  {
    title: "Test 1: Clean content",
    content: "Check out my new blog post about TypeScript programming!",
  },
  {
    title: "Test 2: Suspicious content",
    content: "Amazing deal! Click here to buy now and save 90%!",
  },
  {
    title: "Test 3: Violating content",
    content: "This is a spam message promoting a scam!",
  },
];

for (const { title, content } of tests) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));

  const result = await graph.invoke({ content });

  console.log(`\nDecision: ${result.decision}`);
  console.log(`Message: ${result.message}\n`);
}

// The `ends` option also tells the drawing which nodes check_content
// can reach: they appear as dashed arrows, like conditional edges.
console.log((await graph.getGraphAsync()).drawMermaid());
