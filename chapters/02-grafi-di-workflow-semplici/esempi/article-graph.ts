/**
 * A 3-step article processing workflow:
 *
 *   START → extract_info → analyze_content → generate_summary → END
 *
 * This module only defines the state, the nodes and the graph.
 * The other files in this folder import it and run it.
 */
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

// ---------------------------------------------------------------------------
// Step 1: Define the state
// ---------------------------------------------------------------------------

/**
 * State that flows through the content processing workflow.
 *
 * - articleText: the original article text (input)
 * - wordCount:   number of words in the article (extracted)
 * - topic:       main topic of the article (analyzed)
 * - summary:     final summary of the article (output)
 *
 * Each field without a reducer works like a plain object property:
 * when a node returns a new value, it replaces the old one.
 */
export const ArticleState = Annotation.Root({
  articleText: Annotation<string>,
  wordCount: Annotation<number>,
  topic: Annotation<string>,
  summary: Annotation<string>,
});

/** The full state a node receives. */
export type ArticleStateType = typeof ArticleState.State;

/** A partial update a node returns: only the fields it changes. */
export type ArticleStateUpdate = typeof ArticleState.Update;

// ---------------------------------------------------------------------------
// Step 2: Define the nodes
// ---------------------------------------------------------------------------

/**
 * Node 1: extract basic information from the article.
 *
 * Reads articleText and returns only the wordCount field.
 * The graph merges this update into the existing state.
 */
export function extractInfo(state: ArticleStateType): ArticleStateUpdate {
  const wordCount = state.articleText.split(/\s+/).filter(Boolean).length;

  console.log(`[extract_info] Extracted word count: ${wordCount}`);

  // Return ONLY the fields we want to update.
  return { wordCount };
}

/**
 * Node 2: determine the topic of the article.
 *
 * Simple keyword-based detection. In a later chapter we will call
 * an LLM here instead; for now we focus on how graphs work.
 */
export function analyzeContent(state: ArticleStateType): ArticleStateUpdate {
  const article = state.articleText.toLowerCase();
  const mentions = (...words: string[]) => words.some((word) => article.includes(word));

  let topic: string;
  if (mentions("technology", "computer", "software")) {
    topic = "Technology";
  } else if (mentions("science", "research", "study")) {
    topic = "Science";
  } else if (mentions("business", "market", "economy")) {
    topic = "Business";
  } else {
    topic = "General";
  }

  console.log(`[analyze_content] Determined topic: ${topic}`);

  return { topic };
}

/**
 * Node 3: generate a summary from the information gathered so far.
 *
 * Reads wordCount and topic, which earlier nodes wrote into the state.
 */
export function generateSummary(state: ArticleStateType): ArticleStateUpdate {
  const { wordCount, topic } = state;

  let summary = `This is a ${topic} article with ${wordCount} words. `;
  if (wordCount < 50) {
    summary += "It's a brief piece.";
  } else if (wordCount < 200) {
    summary += "It's a medium-length piece.";
  } else {
    summary += "It's a comprehensive piece.";
  }

  console.log(`[generate_summary] Created summary: ${summary}`);

  return { summary };
}

// ---------------------------------------------------------------------------
// Step 3: Build the graph
// ---------------------------------------------------------------------------

export const graph = new StateGraph(ArticleState)
  // Register each function as a node, under a name.
  .addNode("extract_info", extractInfo)
  .addNode("analyze_content", analyzeContent)
  .addNode("generate_summary", generateSummary)
  // Connect the nodes: edges define the execution order.
  // START and END are the graph's entry and exit points.
  .addEdge(START, "extract_info")
  .addEdge("extract_info", "analyze_content")
  .addEdge("analyze_content", "generate_summary")
  .addEdge("generate_summary", END)
  // Compile the builder into an executable graph.
  .compile();
