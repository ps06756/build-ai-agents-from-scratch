/**
 * Routing straight to END: stop the workflow early.
 *
 *   START → validate_order → [CONDITIONAL]
 *                               ├─→ process_order → END
 *                               └─→ END
 *
 * Run with:
 *   npx tsx chapters/03-archi-condizionali/esempi/03-route-to-end.ts
 */
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

const OrderState = Annotation.Root({
  quantity: Annotation<number>,
  isValid: Annotation<boolean>,
  status: Annotation<string>,
});

type State = typeof OrderState.State;
type Update = typeof OrderState.Update;

function validateOrder(state: State): Update {
  const isValid = Number.isInteger(state.quantity) && state.quantity > 0;
  console.log(`[validate_order] Order is ${isValid ? "valid" : "INVALID"}`);

  return isValid ? { isValid } : { isValid, status: "Rejected: quantity must be a positive integer." };
}

function processOrder(state: State): Update {
  console.log("[process_order] Processing order");
  return { status: `Processed: ${state.quantity} item(s) shipped.` };
}

/**
 * END is just another possible destination:
 * returning it stops the graph without running any other node.
 */
function routeOrder(state: State): "process_order" | typeof END {
  return state.isValid ? "process_order" : END;
}

const graph = new StateGraph(OrderState)
  .addNode("validate_order", validateOrder)
  .addNode("process_order", processOrder)
  .addEdge(START, "validate_order")
  .addConditionalEdges("validate_order", routeOrder, ["process_order", END])
  .addEdge("process_order", END)
  .compile();

for (const quantity of [3, 0]) {
  console.log("=".repeat(60));
  console.log(`Order with quantity: ${quantity}`);
  console.log("=".repeat(60));

  const result = await graph.invoke({ quantity });

  console.log(`\nStatus: ${result.status}\n`);
}
