/**
 * Binary routing: a support request router with 2 paths.
 *
 *   START → classify_request → [CONDITIONAL]
 *                                 ├─→ handle_urgent → END
 *                                 └─→ handle_normal → END
 *
 * Run with:
 *   npx tsx chapters/03-archi-condizionali/esempi/01-request-router.ts
 */
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

// ---------------------------------------------------------------------------
// Step 1: Define the state
// ---------------------------------------------------------------------------

const RequestState = Annotation.Root({
  /** The customer's request (input). */
  requestText: Annotation<string>,
  /** Priority level, set by classify_request. */
  priority: Annotation<"urgent" | "normal">,
  /** Final response to the customer (output). */
  response: Annotation<string>,
});

type State = typeof RequestState.State;
type Update = typeof RequestState.Update;

// ---------------------------------------------------------------------------
// Step 2: Define the nodes
// ---------------------------------------------------------------------------

/**
 * Classify the request as urgent or normal.
 *
 * In a real application you could use an LLM here.
 * For now, we use simple keyword matching.
 */
function classifyRequest(state: State): Update {
  const request = state.requestText.toLowerCase();
  const urgentKeywords = ["urgent", "emergency", "critical", "asap", "immediately"];

  const priority = urgentKeywords.some((keyword) => request.includes(keyword))
    ? "urgent"
    : "normal";

  console.log(`[classify_request] Classified as: ${priority.toUpperCase()}`);

  return { priority };
}

/** Handle urgent requests with high priority. */
function handleUrgent(_state: State): Update {
  console.log("[handle_urgent] Processing URGENT request with priority handling");

  return {
    response:
      "URGENT REQUEST RECEIVED. " +
      "Your request has been escalated to our senior team. " +
      "You will receive a response within 1 hour.",
  };
}

/** Handle normal requests with standard processing. */
function handleNormal(_state: State): Update {
  console.log("[handle_normal] Processing normal request");

  return {
    response:
      "Thank you for your request. " +
      "Your ticket has been created and assigned to our support team. " +
      "You will receive a response within 24 hours.",
  };
}

// ---------------------------------------------------------------------------
// Step 3: Define the routing function
// ---------------------------------------------------------------------------

/**
 * Decide where to send the request.
 *
 * The graph calls this function right after classify_request.
 * It reads the state and returns the name of the next node.
 * The return type lists every valid path, so TypeScript rejects a typo.
 */
function routeRequest(state: State): "handle_urgent" | "handle_normal" {
  console.log(`[route_request] Routing to: ${state.priority} handler`);

  return state.priority === "urgent" ? "handle_urgent" : "handle_normal";
}

// ---------------------------------------------------------------------------
// Step 4: Build the graph with a conditional edge
// ---------------------------------------------------------------------------

const graph = new StateGraph(RequestState)
  .addNode("classify_request", classifyRequest)
  .addNode("handle_urgent", handleUrgent)
  .addNode("handle_normal", handleNormal)
  .addEdge(START, "classify_request")
  // The conditional edge: after classify_request, call routeRequest
  // and go to the node it returns.
  .addConditionalEdges(
    "classify_request", // source node
    routeRequest, // routing function
    {
      // path map: routing function return value → target node
      handle_urgent: "handle_urgent",
      handle_normal: "handle_normal",
    },
  )
  // Both branches end the workflow.
  .addEdge("handle_urgent", END)
  .addEdge("handle_normal", END)
  .compile();

// ---------------------------------------------------------------------------
// Step 5: Test both paths
// ---------------------------------------------------------------------------

const tests = [
  {
    title: "Test 1: URGENT request",
    requestText: "URGENT! My account is locked and I need access immediately!",
  },
  {
    title: "Test 2: Normal request",
    requestText: "I have a question about my billing statement.",
  },
];

for (const { title, requestText } of tests) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
  console.log(`Request: ${requestText}\n`);

  const result = await graph.invoke({ requestText });

  console.log(`\nPriority: ${result.priority}`);
  console.log(`Response: ${result.response}\n`);
}
