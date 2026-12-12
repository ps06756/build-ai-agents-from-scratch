/**
 * Hello World with LangGraph: a chatbot graph with a single node.
 *
 *   START → chatbot → END
 *
 * The chatbot node sends the whole conversation to Claude
 * and adds the reply to the state.
 *
 * This module only defines the LLM, the node and the graph.
 * The other files in this folder import it and run it.
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";

// ---------------------------------------------------------------------------
// Step 1: Create the LLM
// ---------------------------------------------------------------------------

// The constructor reads ANTHROPIC_API_KEY from the environment,
// and throws "Anthropic API key not found" if it is missing.
const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// ---------------------------------------------------------------------------
// Step 2: The state
// ---------------------------------------------------------------------------

// MessagesAnnotation is a prebuilt state with a single field, `messages`:
// the list of all messages in the conversation, from the user and from the AI.
// Its reducer, messagesStateReducer, appends the messages a node returns
// to the existing list, instead of replacing the list.
type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;

// ---------------------------------------------------------------------------
// Step 3: Define the chatbot node
// ---------------------------------------------------------------------------

/**
 * Call the LLM with the current conversation and return its reply.
 */
async function chatbot(state: State): Promise<Update> {
  // Call the LLM with the entire message history.
  // This is how the AI "remembers" the previous messages.
  const response = await llm.invoke(state.messages);

  // Return only the new message.
  // The reducer appends it to the existing messages:
  // if the state had [msg1, msg2], now it has [msg1, msg2, response].
  return { messages: [response] };
}

// ---------------------------------------------------------------------------
// Step 4: Build the graph
// ---------------------------------------------------------------------------

export const graph = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  .addEdge(START, "chatbot")
  .addEdge("chatbot", END)
  .compile();
