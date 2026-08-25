"""
Multi-Turn Conversation Example with LangGraph

This example demonstrates a multi-turn conversation where:
1. User sends multiple messages
2. AI responds to each message
3. Conversation history is maintained (short-term memory)
4. AI can reference earlier parts of the conversation

HOW TO RUN THIS EXAMPLE:
1. Get your Anthropic API key from: https://console.anthropic.com/
2. Set it as an environment variable:
   - On Linux/Mac: export ANTHROPIC_API_KEY='your-api-key-here'
   - On Windows: set ANTHROPIC_API_KEY=your-api-key-here
3. Install required packages: pip install langgraph langchain-anthropic
4. Run this file: python multi_turn_conversation.py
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
    The add_messages reducer ensures messages are appended, not replaced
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
    # This is how the AI "remembers" previous conversation
    response = llm.invoke(messages)

    # Return only the new message
    # The add_messages reducer will append this to the existing messages
    # So if state had [msg1, msg2], after this it will have [msg1, msg2, response]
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
    """Run a multi-turn conversation"""

    # Check if API key is set
    if "ANTHROPIC_API_KEY" not in os.environ:
        print("Error: Please set ANTHROPIC_API_KEY environment variable")
        print("Example: export ANTHROPIC_API_KEY='your-api-key-here'")
        return

    print("=" * 60)
    print("Multi-Turn Conversation Example")
    print("=" * 60)
    print("This demonstrates how the AI maintains conversation history\n")

    # Start with an initial message
    messages = [{"role": "user", "content": "My name is Alice. What's the capital of France?"}]

    # Turn 1
    print("TURN 1:")
    print(f"User: {messages[0]['content']}")

    result = graph.invoke({"messages": messages})
    messages = result["messages"]

    print(f"Assistant: {messages[1].content}")

    # Turn 2 - Test if AI remembers the name
    print("\n" + "-" * 60)
    print("TURN 2:")
    new_user_message = "What's my name?"
    messages.append({"role": "user", "content": new_user_message})

    print(f"User: {new_user_message}")

    result = graph.invoke({"messages": messages})
    messages = result["messages"]

    print(f"Assistant: {messages[3].content}")

    # Turn 3 - Test if AI remembers the capital
    print("\n" + "-" * 60)
    print("TURN 3:")
    new_user_message = "What capital did you tell me about earlier?"
    messages.append({"role": "user", "content": new_user_message})

    print(f"User: {new_user_message}")

    result = graph.invoke({"messages": messages})
    messages = result["messages"]

    print(f"Assistant: {messages[5].content}")

    print("\n" + "=" * 60)
    print("Conversation Summary:")
    print(f"Total messages exchanged: {len(messages)}")
    print(f"User messages: {len([m for m in messages if hasattr(m, 'type') and m.type == 'human'])}")
    print(f"AI messages: {len([m for m in messages if hasattr(m, 'type') and m.type == 'ai'])}")
    print("=" * 60)

    print("\nNotice how the AI remembered:")
    print("1. Your name (Alice) from Turn 1")
    print("2. The capital (Paris) from Turn 1")
    print("This is short-term memory in action!")


if __name__ == "__main__":
    main()
