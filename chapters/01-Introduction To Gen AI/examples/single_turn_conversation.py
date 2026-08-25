"""
Single Turn Conversation Example with LangGraph

This example demonstrates a simple single-turn conversation where:
1. User sends a message
2. AI responds
3. Conversation ends

No conversation history is maintained across multiple runs.

HOW TO RUN THIS EXAMPLE:
1. Get your Anthropic API key from: https://console.anthropic.com/
2. Set it as an environment variable:
   - On Linux/Mac: export ANTHROPIC_API_KEY='your-api-key-here'
   - On Windows: set ANTHROPIC_API_KEY=your-api-key-here
3. Install required packages: pip install langgraph langchain-anthropic
4. Run this file: python single_turn_conversation.py
"""

from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langchain_anthropic import ChatAnthropic
import os


# Define the State
class State(TypedDict):
    """
    State represents the data flowing through the graph.
    messages: List of conversation messages (user and AI)
    """
    messages: Annotated[list, add_messages]


# Initialize the LLM
llm = ChatAnthropic(model=os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-6"))


def chatbot(state: State):
    """
    Chatbot node that calls the LLM.

    Args:
        state: Current state containing messages

    Returns:
        Updated state with AI response appended to messages
    """
    # Get all messages from state (includes conversation history)
    messages = state["messages"]

    # Call the LLM with the entire message history
    response = llm.invoke(messages)

    # Return only the new message
    # The add_messages reducer will append this to the existing messages
    return {"messages": [response]}


# Build the graph
graph_builder = StateGraph(State)

# Add the chatbot node
graph_builder.add_node("chatbot", chatbot)

# Add edges: START -> chatbot -> END
graph_builder.add_edge(START, "chatbot")
graph_builder.add_edge("chatbot", END)

# Compile the graph
graph = graph_builder.compile()


def main():
    """Run a single-turn conversation"""

    # Check if API key is set
    if "ANTHROPIC_API_KEY" not in os.environ:
        print("Error: Please set ANTHROPIC_API_KEY environment variable")
        print("Example: export ANTHROPIC_API_KEY='your-api-key-here'")
        return

    print("=" * 60)
    print("Single Turn Conversation Example")
    print("=" * 60)

    # Single message from user
    user_message = "Hello! Can you introduce yourself?"

    print(f"\nUser: {user_message}")

    # Invoke the graph with the user message
    result = graph.invoke(
        {"messages": [{"role": "user", "content": user_message}]}
    )

    # Extract and print the AI response
    ai_response = result["messages"][1].content
    print(f"\nAssistant: {ai_response}")

    print("\n" + "=" * 60)
    print("Conversation ended")
    print("=" * 60)


if __name__ == "__main__":
    main()
