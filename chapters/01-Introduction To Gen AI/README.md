Before we get started with writing some actual code, it is important to understand, basics of GenAI

### LLM
Large Language Models (LLM) are models developed by multiple different companies
which take a sequence of messages as input and based on that give another message as output.
The output message given by LLM can be:

1. A simple text message
2. A simple text message with some additional tool calls (if required)

For example, let's say the sequence of messages which I send Claude 4 Sonnet is this
```python
[
  HumanMessage(content="What is the capital of USA ?")
]
```

It might reply with
```python
AIMessage(content="The capital of USA is Washington DC")
```

In this case, the question was simple enough that LLM was able to reply based on
its already done training

But let's say I ask the LLM model a question for which it needs to "talk" to external world. Say,

```python
[
    HumanMessage(content="What is the current temperature in Washington DC ? ")
]
```
Since, LLM doesn't have access to the latest weather information in Washington DC , it might reply with
```python
[
    AIMessage(content"To get the current temperature in Washington DC, I need to search the web",
              tool_calls=[GoogleSearchTool(query="Weather in Washington DC")])
]
```
Here the LLM indicated that to answer my query , it needs to call external "GoogleSearchTool"

### AI Agents
AI Agents are powerful workflows (flowchart on steroids), which call LLM multiple times , process the response
and if needed call LLM again and again to achieve a particular task.

For example, let's say you are building a customer support agent to answer user queries

In this case your customer support agent would have the following steps

```mermaid
flowchart TD
    A[Start] --> B[Receive User Query]
    B --> C[Load Relevant Context Files]
    C --> D[Generate Response]
    D --> E[Send Answer to User]
    E --> F{User Responds?}
    F -->|Yes| B
    F -->|No| G[End Session]
```

This is a pretty simple workflow and we would have to code up this workflow either by ourselves or by using some framework
like **langgraph**

Of course, the actual agents that you will develop can be much more complex. We will see how to develop both simple and complex agents pretty soon!

### Retrieval Augmented Generation
Retrieval Augmented Generation (RAG) is a technique where we first retrieve relevant information from a knowledge base or document collection, and then provide that information to the LLM to generate an accurate response. This allows the LLM to answer questions about your specific data that it wasn't trained on.

For example, let's say you have a company with hundreds of internal policy documents, and an employee asks:

```python
[
    HumanMessage(content="What is our company's policy on remote work?")
]
```

Without RAG, the LLM wouldn't know your specific company policies. But with RAG:

1. **Retrieve**: Search through your company documents and find the most relevant ones about remote work policy
2. **Augment**: Add these retrieved documents as context to the LLM prompt
3. **Generate**: The LLM reads the provided documents and generates an accurate answer based on your actual policies

```python
[
    HumanMessage(content="""
    Context Documents:
    - Remote Work Policy.pdf: "Employees may work remotely up to 3 days per week..."
    - HR Guidelines.pdf: "Remote work requests must be approved by direct manager..."

    Question: What is our company's policy on remote work?
    """)
]
```

The LLM can now provide an accurate answer based on your actual company policies, not just generic information from its training data.

### Session
A session represents a single continuous interaction between a user and an AI agent. It starts when the user begins a conversation and ends when they close it or the system times out due to inactivity. Each session maintains its own context and conversation history.

Think of a session like a phone call - everything discussed during that one phone call is part of the same session. When you hang up and call back later, that's a new session.

For example, imagine you're using a customer support chatbot on a website:

**Session 1 (Monday morning):**
```python
[
    HumanMessage(content="I need help resetting my password"),
    AIMessage(content="I can help with that. What's your email address?"),
    HumanMessage(content="john@example.com"),
    AIMessage(content="I've sent a password reset link to john@example.com"),
    HumanMessage(content="Thanks!"),
    AIMessage(content="You're welcome! Is there anything else I can help with?"),
    HumanMessage(content="No, that's all")
]
# User closes chat window - Session 1 ends
```

**Session 2 (Monday afternoon - user returns with a different issue):**
```python
[
    HumanMessage(content="How do I update my billing information?"),
    AIMessage(content="I can help you update your billing information...")
]
# This is a NEW session - the AI doesn't automatically remember the password reset conversation from Session 1
```

In Session 2, the AI starts fresh. It doesn't remember that earlier you asked about password reset, because that was in a different session. Each session is independent unless the system explicitly implements cross-session memory (which we'll discuss in the Memory section below).

Common session characteristics:
- Has a unique session ID to identify it
- Maintains conversation history while active
- Typically expires after a period of inactivity (e.g., 30 minutes)
- Can be explicitly ended by the user (closing chat, logging out, etc.)

### Memory
Memory in AI agents refers to the ability to remember and use information from past interactions. There are two main types of memory: short-term and long-term.

#### Short-Term Memory
Short-term memory is the conversation history within a single session. The LLM can remember what was discussed earlier in the current conversation and use that context to provide relevant responses.

For example, imagine you're chatting with a personal shopping assistant:

```python
[
    HumanMessage(content="I'm looking for a gift for my mom"),
    AIMessage(content="I'd be happy to help! What are your mom's interests?"),
    HumanMessage(content="She loves gardening and reading mystery novels"),
    AIMessage(content="Great! Based on that, I'd suggest..."),
    HumanMessage(content="What about something under $50?")
]
```

Notice how in the last message, you just said "something under $50" without mentioning it's for your mom or what her interests are. The AI can respond appropriately because it has short-term memory of the conversation - it remembers you're shopping for your mom who loves gardening and mystery novels.

Without short-term memory, the AI would respond to "What about something under $50?" with "Under $50 for what?" because it wouldn't remember the conversation context.

#### Long-Term Memory
Long-term memory is persistent information stored across multiple sessions. This allows the AI to remember things about you even after the conversation ends and you come back days or weeks later.

For example, imagine you use a fitness coaching app:

**Day 1:**
```python
[
    HumanMessage(content="I want to start working out"),
    AIMessage(content="Great! What are your fitness goals?"),
    HumanMessage(content="I want to run a 5K in 3 months. I'm a complete beginner."),
    AIMessage(content="Perfect! Let's start with a beginner running plan...")
]
# System saves to long-term memory: {goal: "5K in 3 months", experience_level: "beginner", start_date: "2024-01-15"}
```

**Day 15 (Two weeks later):**
```python
[
    HumanMessage(content="Hey, I'm back!"),
    AIMessage(content="Welcome back! How has your 5K training been going? You should be on week 2 of the beginner plan now."),
]
```

The AI remembered your goal, experience level, and start date from your first conversation. This is long-term memory in action - it stored this information in a database and retrieved it when you returned.

Common implementations of long-term memory include:
- User profiles stored in databases
- Conversation summaries saved for each user
- Key facts and preferences extracted and stored
- Important decisions or actions taken in previous sessions

### Tools
Tools are functions or capabilities that an LLM can call to interact with the external world. While LLMs are great at understanding and generating text, they can't directly access real-time information, perform calculations, query databases, or interact with APIs. Tools bridge this gap by giving the LLM the ability to take actions.

When you provide tools to an LLM, you're essentially giving it a set of functions it can call when needed. The LLM decides which tool to use based on the user's request, calls it with appropriate parameters, receives the result, and then uses that information to formulate its response.

For example, imagine you're building a travel assistant agent. You might provide it with these tools:

**Tool Definitions:**
```python
tools = [
    {
        "name": "search_flights",
        "description": "Search for available flights between two cities",
        "parameters": {
            "origin": "string - departure city",
            "destination": "string - arrival city",
            "date": "string - travel date in YYYY-MM-DD format"
        }
    },
    {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "parameters": {
            "city": "string - city name"
        }
    },
    {
        "name": "calculate_budget",
        "description": "Calculate total trip cost",
        "parameters": {
            "flight_cost": "number",
            "hotel_cost": "number",
            "days": "number"
        }
    }
]
```

**Conversation with Tools:**
```python
[
    HumanMessage(content="I want to fly from New York to Paris on December 25th. What's the weather like there?"),

    AIMessage(
        content="Let me search for flights and check the weather for you.",
        tool_calls=[
            ToolCall(name="search_flights", parameters={"origin": "New York", "destination": "Paris", "date": "2024-12-25"}),
            ToolCall(name="get_weather", parameters={"city": "Paris"})
        ]
    ),

    ToolMessage(name="search_flights", content="Found 5 flights ranging from $450 to $850"),
    ToolMessage(name="get_weather", content="Paris: 45°F, Cloudy with light rain"),

    AIMessage(content="I found 5 available flights from New York to Paris on December 25th, with prices ranging from $450 to $850. The weather in Paris is currently 45°F and cloudy with light rain, so pack accordingly!"),

    HumanMessage(content="If I book the $450 flight and spend $100/night for 3 nights on hotel, what's my total?"),

    AIMessage(
        content="Let me calculate that for you.",
        tool_calls=[
            ToolCall(name="calculate_budget", parameters={"flight_cost": 450, "hotel_cost": 100, "days": 3})
        ]
    ),

    ToolMessage(name="calculate_budget", content="Total: $750 (Flight: $450 + Hotel: $300)"),

    AIMessage(content="Your total trip cost would be $750, which includes the $450 flight and $300 for 3 nights at the hotel.")
]
```

Notice how the LLM:
1. **Identified the need** for external information (flights and weather)
2. **Selected the right tools** from the available options
3. **Called multiple tools** in parallel to be efficient
4. **Used the results** to provide a comprehensive answer
5. **Called another tool** when asked to calculate the budget

Common types of tools include:
- **Search tools**: Web search, database queries, document search
- **API calls**: Weather APIs, flight booking APIs, payment processing
- **Calculators**: Mathematical operations, currency conversion, date calculations
- **Data operations**: Read/write files, query databases, update spreadsheets
- **Communication**: Send emails, post to Slack, create notifications

Tools are what transform a simple chatbot into a powerful AI agent that can actually get things done in the real world!

### Human In The Loop
Human In The Loop (HITL) is a design pattern where the AI agent pauses during execution to ask for human approval or input before proceeding with critical actions. This is important for tasks where you want human oversight, such as making financial transactions, sending important emails, or deleting data.

Instead of the AI agent autonomously completing every step, it stops at key decision points and waits for a human to review and approve the action. This ensures safety, accuracy, and gives users control over important decisions.

For example, imagine you're building an automated email response agent for customer support:

**Without Human In The Loop (Fully Automated):**
```python
[
    CustomerEmail(content="I want a refund for order #12345"),

    AIMessage(
        content="I'll process the refund right away.",
        tool_calls=[
            ToolCall(name="process_refund", parameters={"order_id": "12345", "amount": 299.99}),
            ToolCall(name="send_email", parameters={"to": "customer@example.com", "subject": "Refund Processed"})
        ]
    ),

    # Refund processed automatically - no human oversight!
]
```

This is risky because the AI might process refunds that shouldn't be approved (e.g., past the return window, already refunded, fraudulent request).

**With Human In The Loop:**
```python
[
    CustomerEmail(content="I want a refund for order #12345"),

    AIMessage(content="I've reviewed the refund request. Here's what I found:"),

    ToolCall(name="get_order_details", parameters={"order_id": "12345"}),
    ToolMessage(content="Order #12345: $299.99, purchased 45 days ago, return window is 30 days"),

    AIMessage(
        content="This order is outside the 30-day return window. Request refund anyway?",
        requires_human_approval=True,
        proposed_action="Process $299.99 refund for order #12345"
    ),

    # ⏸️ SYSTEM PAUSES - Waiting for human approval

    HumanMessage(content="The customer is a VIP. Approve the refund as an exception."),

    AIMessage(
        content="Understood. Processing the refund now.",
        tool_calls=[
            ToolCall(name="process_refund", parameters={"order_id": "12345", "amount": 299.99}),
            ToolCall(name="send_email", parameters={"to": "customer@example.com", "subject": "Refund Approved"})
        ]
    )
]
```

In this example, the AI agent:
1. **Gathered information** about the order
2. **Identified a problem** (outside return window)
3. **Paused and asked for human input** instead of automatically denying or approving
4. **Waited for approval** from a human supervisor
5. **Proceeded with the action** only after getting approval

Common use cases for Human In The Loop:
- **Financial transactions**: Approving payments, refunds, or transfers above a certain amount
- **Sensitive communications**: Reviewing emails before sending to important clients or stakeholders
- **Data modifications**: Confirming before deleting records or making bulk changes
- **Policy exceptions**: Handling edge cases that fall outside normal rules
- **High-stakes decisions**: Any action with significant consequences that requires judgment

Human In The Loop strikes a balance between automation (for efficiency) and human oversight (for safety and quality). It's especially valuable when you're first deploying an AI agent and want to build trust before giving it more autonomy.
