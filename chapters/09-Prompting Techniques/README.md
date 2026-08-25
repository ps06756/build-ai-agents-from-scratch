# Chapter 9: Prompting Techniques

## What You'll Learn

Effective prompting is crucial for getting the best results from LLMs in your AI agents. The way you structure and phrase your prompts can dramatically impact the quality, accuracy, and usefulness of the responses.

This chapter covers fundamental prompting techniques that every AI agent builder should master.

By the end of this chapter, you'll be able to:
- Choose between zero-shot and few-shot prompting for different tasks
- Structure conversations using system and user messages effectively
- Use reasoning-oriented prompting and verifiable intermediate artifacts for complex tasks
- Create reusable prompt templates for consistent results

## Key Concepts

### 1. **Zero-Shot vs Few-Shot Prompting**

**Zero-Shot Prompting:**
Asking the LLM to perform a task without providing any examples.

**When to use:**
- Simple, straightforward tasks
- Tasks the model is well-trained on
- When you want the model's default behavior

**Few-Shot Prompting:**
Providing 2-5 examples before asking the LLM to perform the task.

**When to use:**
- Complex or ambiguous tasks
- When you need a specific output format
- Tasks requiring domain-specific knowledge
- When zero-shot doesn't give consistent results

**Trade-offs:**
| Aspect | Zero-Shot | Few-Shot |
|--------|-----------|----------|
| Prompt Length | Shorter | Longer |
| Consistency | Variable | More consistent |
| Cost | Lower | Higher |
| Setup Time | Minimal | Requires examples |

### 2. **System vs User Messages**

Different message roles serve different purposes in chat-based LLM interactions:

**SystemMessage:**
- Sets the AI's role, personality, and behavior
- Defines output formatting rules
- Establishes constraints and guidelines
- Persists across the entire conversation

**HumanMessage:**
- Represents user input
- Contains the actual query or task

**AIMessage:**
- Represents AI's previous responses
- Used in multi-turn conversations to maintain context

**Example use cases:**
- Customer support agent with specific tone and policies
- Technical expert with domain knowledge
- Content moderator with specific rules

### 3. **Reasoning-Oriented Prompting**

Ask the model to solve complex work carefully, then return a concise answer or a structured, verifiable artifact. Do not depend on exposing private reasoning for debugging; use tests, citations, calculations, and tool traces instead.

**How it works:**
Simply add phrases like:
- "Let's think step by step"
- "Let's solve this step by step"
- "Let's break this down"

**Why CoT works:**
- Makes fewer logical errors
- Provides more accurate final answers
- Allows debugging of reasoning process
- Handles complex, multi-step problems better

**Best for:**
- Mathematical problems
- Logical reasoning tasks
- Multi-step decision making
- Code debugging and analysis

**Enhanced with few-shot:**
Combine CoT with few-shot by showing examples of step-by-step reasoning.

### 4. **Prompt Templates**

Reusable prompt structures with placeholders for dynamic content.

**Benefits:**
- **Reusability** - Write once, use many times
- **Consistency** - Same structure for similar tasks
- **Maintainability** - Update in one place
- **Type Safety** - Variables are clearly defined

**Types:**
- **PromptTemplate** - Simple text templates
- **ChatPromptTemplate** - Templates with message roles
- **Templates with history** - Include conversation context using `MessagesPlaceholder`

**Use cases:**
- Sentiment analysis for different texts
- Email generation with varying tones
- Code reviews with consistent criteria
- Conversational agents maintaining context

## Practical Applications

### Pattern 1: Customer Support Agent
Uses **system messages** to define behavior and **templates** for consistent responses:
- Define role and guidelines in system message
- Use templates for common queries
- Maintain conversation history

### Pattern 2: Math Problem Solver
Combines **CoT** with **few-shot** for accurate results:
- Provide examples of step-by-step solutions
- Trigger CoT with "Let's solve this step by step"
- Get more reliable answers

### Pattern 3: Content Classifier
Uses **few-shot** prompting for specific format:
- Provide examples of classifications
- Ensure consistent output format
- Handle edge cases better

### Pattern 4: Multi-Turn Conversation
Uses **templates with history** and **system messages**:
- System message defines assistant behavior
- MessagesPlaceholder maintains context
- Template formats each turn consistently

## Best Practices

1. **Start simple** - Try zero-shot before adding examples
2. **Be specific in system messages** - Clearly define role and constraints
3. **Use CoT for complex tasks** - Add "step by step" for reasoning tasks
4. **Template common patterns** - Create reusable templates for repeated tasks
5. **Test and iterate** - Refine prompts based on results
6. **Combine techniques** - Few-shot + CoT often works best for complex tasks
7. **Keep templates generic** - Design for reusability across similar use cases

## When to Use Each Technique

**Zero-Shot:**
✅ Simple classification tasks
✅ General knowledge questions
✅ Standard formatting tasks

**Few-Shot:**
✅ Domain-specific tasks
✅ Custom output formats
✅ Inconsistent zero-shot results

**System Messages:**
✅ Defining AI personality/role
✅ Setting behavioral rules
✅ Specifying output constraints

**Reasoning-oriented prompts:**
✅ Math problems
✅ Logical reasoning
✅ Multi-step workflows
✅ Complex analysis

**Prompt Templates:**
✅ Repeated similar tasks
✅ Building AI agents
✅ Maintaining consistency
✅ Production applications

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[prompting_techniques.ipynb](./prompting_techniques.ipynb)** notebook in this directory.

The notebook includes:
- Zero-shot vs few-shot comparison examples
- System message examples (customer support, technical expert)
- Multi-turn conversation with message history
- Reasoning examples with concise outputs and verifiable results
- Practical prompt templates (sentiment, email generation, conversational)
- Best practices and real-world applications

---

**Previous Chapter**: [Chapter 8 - Command Pattern for Routing](../08-Command%20Pattern%20for%20Routing/)
**Next Chapter**: [Chapter 10 - Structured Output](../10-Structured%20Output/)

**Note**: These fundamental prompting techniques will be used throughout your AI agent development. Master them before moving to more advanced patterns!
