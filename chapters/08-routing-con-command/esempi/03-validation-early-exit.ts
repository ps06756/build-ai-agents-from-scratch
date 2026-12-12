/**
 * Early exit with Command: a validation workflow.
 *
 *   START → validate_input → [COMMAND]
 *                               ├─→ process_data → END   (valid data)
 *                               └─→ END                  (invalid data)
 *
 * When the data is invalid, validate_input returns a Command with
 * goto: END, so process_data never runs.
 *
 * Run with:
 *   npx tsx chapters/08-routing-con-command/esempi/03-validation-early-exit.ts
 */
import { Annotation, Command, END, START, StateGraph } from "@langchain/langgraph";

/** A user record with every field present. */
type User = { name: string; email: string; age: number };

const ValidationState = Annotation.Root({
  /** Raw input: any field may be missing. */
  data: Annotation<Partial<User>>,
  /** Whether the data passed validation. */
  isValid: Annotation<boolean>,
  /** Why validation failed (only set when isValid is false). */
  errorMessage: Annotation<string>,
  /** The validated user (only set when isValid is true). */
  user: Annotation<User>,
  /** Result of process_data (output). */
  processedData: Annotation<{ nameUpper: string; emailDomain: string; ageCategory: string }>,
});

type State = typeof ValidationState.State;
type Update = typeof ValidationState.Update;

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

/**
 * Validate the input data.
 *
 * If it is invalid, go straight to END and skip processing.
 * If it is valid, save it as a complete User and continue to process_data.
 */
function validateInput(state: State): Command<unknown, Update, "process_data" | typeof END> {
  const { name, email, age } = state.data;
  console.log(`[validate_input] Validating: ${JSON.stringify(state.data)}`);

  if (name === undefined || email === undefined || age === undefined) {
    const missing = Object.entries({ name, email, age })
      .filter(([, value]) => value === undefined)
      .map(([field]) => field);
    const errorMessage = `Missing required fields: ${missing.join(", ")}`;
    console.log(`[validate_input] ❌ ${errorMessage} → END`);

    return new Command({ goto: END, update: { isValid: false, errorMessage } });
  }

  if (!Number.isInteger(age) || age < 0) {
    const errorMessage = "Age must be a non-negative integer";
    console.log(`[validate_input] ❌ ${errorMessage} → END`);

    return new Command({ goto: END, update: { isValid: false, errorMessage } });
  }

  console.log("[validate_input] ✅ Validation passed → process_data");

  // After the checks above, TypeScript knows that name, email and age
  // are all defined, so { name, email, age } is a complete User.
  return new Command({ goto: "process_data", update: { isValid: true, user: { name, email, age } } });
}

/** Process valid data. It never runs when validation fails. */
function processData(state: State): Update {
  const { name, email, age } = state.user;

  const processedData = {
    nameUpper: name.toUpperCase(),
    emailDomain: email.split("@")[1] ?? "",
    ageCategory: age >= 18 ? "adult" : "minor",
  };
  console.log(`[process_data] Processed: ${JSON.stringify(processedData)}`);

  return { processedData };
}

// ---------------------------------------------------------------------------
// Graph
// ---------------------------------------------------------------------------

const graph = new StateGraph(ValidationState)
  // END is a valid destination too: listing it in `ends` draws the early exit.
  .addNode("validate_input", validateInput, { ends: ["process_data", END] })
  .addNode("process_data", processData)
  .addEdge(START, "validate_input")
  .addEdge("process_data", END)
  .compile();

// ---------------------------------------------------------------------------
// Test the valid path and both early exits
// ---------------------------------------------------------------------------

const tests: { title: string; data: Partial<User> }[] = [
  {
    title: "Test 1: Valid data",
    data: { name: "Alice", email: "alice@example.com", age: 25 },
  },
  {
    title: "Test 2: Missing fields",
    data: { name: "Bob" },
  },
  {
    title: "Test 3: Invalid age",
    data: { name: "Carol", email: "carol@example.com", age: -5 },
  },
];

for (const { title, data } of tests) {
  console.log("=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));

  const result = await graph.invoke({ data });

  console.log(`\nValid: ${result.isValid}`);
  console.log(`Error: ${result.errorMessage ?? "none"}`);
  console.log(`Processed data: ${result.processedData ? JSON.stringify(result.processedData) : "skipped"}\n`);
}
