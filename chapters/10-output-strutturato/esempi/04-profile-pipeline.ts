/**
 * Structured output in a graph: a user profile extraction pipeline.
 *
 *   START → extract → enrich → END
 *
 * Each node calls the model with a different schema. The typed objects
 * go into the state, so the next node reads fields, not free text.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/10-output-strutturato/esempi/04-profile-pipeline.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// Step 1: Define the schemas and their types
// ---------------------------------------------------------------------------

const UserProfile = z
  .object({
    name: z.string(),
    age: z.number().int(),
    interests: z.array(z.string()),
    location: z.string().optional(),
  })
  .describe("User profile information.");

type UserProfile = z.infer<typeof UserProfile>;

const ProfileEnrichment = z
  .object({
    profileComplete: z.boolean().describe("Whether the profile has all required fields"),
    missingFields: z.array(z.string()).describe("List of missing fields, if any"),
    recommendedGroups: z.array(z.string()).describe("Recommended groups based on interests"),
  })
  .describe("Enriched profile with recommendations.");

type ProfileEnrichment = z.infer<typeof ProfileEnrichment>;

// ---------------------------------------------------------------------------
// Step 2: Define the state, using the schema types
// ---------------------------------------------------------------------------

const ProfileState = Annotation.Root({
  rawText: Annotation<string>,
  profile: Annotation<UserProfile>,
  enrichment: Annotation<ProfileEnrichment>,
  status: Annotation<string>,
});

type State = typeof ProfileState.State;
type Update = typeof ProfileState.Update;

// ---------------------------------------------------------------------------
// Step 3: Define the nodes
// ---------------------------------------------------------------------------

// Create the structured models once and reuse them in the nodes.
const profileExtractor = llm.withStructuredOutput(UserProfile, { method: "jsonSchema" });
const profileEnricher = llm.withStructuredOutput(ProfileEnrichment, { method: "jsonSchema" });

/** Extract a user profile from raw text. */
async function extractProfile(state: State): Promise<Update> {
  console.log("[extract] Extracting profile...");

  const profile = await profileExtractor.invoke([
    new SystemMessage("Extract user profile information from the given text."),
    new HumanMessage(state.rawText),
  ]);

  console.log(`[extract] Extracted: ${profile.name}, ${profile.age} years old`);
  return { profile, status: "profile_extracted" };
}

/** Enrich the profile with recommendations. */
async function enrichProfile(state: State): Promise<Update> {
  console.log("[enrich] Enriching profile...");

  // The prompt is built from typed fields, not from the previous model's text.
  const { profile } = state;
  const prompt = `User Profile:
- Name: ${profile.name}
- Age: ${profile.age}
- Interests: ${profile.interests.join(", ")}
- Location: ${profile.location ?? "Not specified"}

Analyze this profile and provide:
1. Whether the profile is complete (has name, age, interests, location)
2. Any missing fields
3. Recommend 3-5 groups or communities based on their interests`;

  const enrichment = await profileEnricher.invoke([
    new SystemMessage("You are a profile analyst."),
    new HumanMessage(prompt),
  ]);

  console.log(`[enrich] Complete: ${enrichment.profileComplete}`);
  return { enrichment, status: "complete" };
}

// ---------------------------------------------------------------------------
// Step 4: Build the graph
// ---------------------------------------------------------------------------

const graph = new StateGraph(ProfileState)
  .addNode("extract", extractProfile)
  .addNode("enrich", enrichProfile)
  .addEdge(START, "extract")
  .addEdge("extract", "enrich")
  .addEdge("enrich", END)
  .compile();

// ---------------------------------------------------------------------------
// Step 5: Run it
// ---------------------------------------------------------------------------

const result = await graph.invoke({
  rawText:
    "I'm Alex Chen, 24 years old. I love hiking, photography, and learning about AI. Based in San Francisco.",
  status: "new",
});

console.log("\nProfile:", result.profile);
console.log("Enrichment:", result.enrichment);
console.log(`Status: ${result.status}`);
