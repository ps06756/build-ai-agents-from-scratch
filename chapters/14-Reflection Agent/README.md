# Chapter 14: Reflection Agent

## What You'll Learn

The **Reflection** pattern creates agents that can critique and improve their own work through iterative self-evaluation. This pattern is powerful for tasks where quality matters more than speed.

By the end of this chapter, you'll be able to:
- Understand the Reflection pattern and its benefits
- Implement a self-critiquing agent using LangGraph
- Build agents that iteratively improve their outputs
- Use structured feedback for improvement
- Balance quality vs. cost in iterative refinement
- Apply reflection to code generation, writing, and analysis tasks

## What is Reflection?

**Reflection** is a pattern where the agent:
1. **Generates** an initial response
2. **Reflects** on its own output (self-critique)
3. **Improves** based on the reflection
4. **Repeats** until satisfied or max iterations reached

## Why Reflection?

### Self-Improvement
The agent doesn't just generate once and stop - it reviews and refines:
```
Iteration 1:
  Generate: [Basic response]
  Reflect: "This is okay but lacks detail and has errors"

Iteration 2:
  Generate: [Improved response]
  Reflect: "Better, but still needs more examples"

Iteration 3:
  Generate: [Polished response]
  Reflect: "This looks complete and accurate"
  Done!
```

### Higher Quality
- Multiple iterations = better output
- Catches its own mistakes
- Refines based on specific criteria
- No human feedback needed during iteration

### Structured Critique
Reflection is guided by criteria:
- Accuracy: Is it correct?
- Completeness: Is anything missing?
- Clarity: Is it well-explained?
- Examples: Are there enough examples?
- Edge cases: Are corner cases handled?

## The Reflection Loop

```
USER QUERY
    ↓
GENERATOR
  ├─ Create initial response
    ↓
REFLECTOR
  ├─ Critique the response
  ├─ Identify issues
  └─ Suggest improvements
    ↓
Satisfied? (or max iterations?)
  ├─→ NO: GENERATOR (with feedback) → REFLECTOR (loop)
  └─→ YES: FINAL RESPONSE
```

## Key Components

### 1. **Generator**
- Creates or improves the response
- First iteration: from scratch
- Later iterations: incorporates feedback

### 2. **Reflector**
- Analyzes the generated output
- Identifies strengths and weaknesses
- Suggests specific improvements
- Decides if output is good enough

### 3. **Reflection Schema**
Structured feedback using Pydantic:
```python
class Reflection(BaseModel):
    quality_score: int  # 1-10
    strengths: List[str]  # What's good
    weaknesses: List[str]  # What needs work
    suggestions: List[str]  # Specific improvements
    is_satisfactory: bool  # Good enough?
```

### 4. **Iteration Control**
- Stop when quality is high enough
- Or max iterations reached (prevent infinite loops)
- Balance quality vs. cost

## Reflection vs Other Patterns

| Aspect | Reflection | ReACT | Plan-and-Execute |
|--------|------------|-------|------------------|
| **Iterations** | Multiple drafts | Tool-use loops | Linear execution |
| **Focus** | Quality | Reasoning | Structure |
| **Self-Critique** | Central | None | None |
| **Best For** | High-quality output | Multi-step tasks | Predictable workflows |
| **Cost** | High (multiple LLM calls) | Medium | Medium |
| **Speed** | Slow | Medium | Fast |

## When to Use Reflection

### Perfect For:
✅ High-quality content generation (essays, reports)
✅ Code generation and refinement
✅ Creative tasks (stories, designs)
✅ When quality matters more than speed
✅ Tasks with subjective quality criteria
✅ Self-improving systems

### Not Ideal For:
❌ Simple queries
❌ Time-sensitive tasks
❌ When first draft is good enough
❌ Highly constrained outputs
❌ Budget-constrained applications

## Types of Reflection

### 1. **Content Reflection**
Focus on the content quality:
- Is it accurate?
- Is it complete?
- Does it answer the question?

### 2. **Style Reflection**
Focus on presentation:
- Is it clear?
- Is it well-structured?
- Is the tone appropriate?

### 3. **Technical Reflection**
For code or technical content:
- Does it work correctly?
- Is it efficient?
- Does it handle edge cases?
- Is it well-documented?

### 4. **Multi-Criteria Reflection**
Combines multiple aspects:
- Correctness AND clarity
- Completeness AND conciseness
- Functionality AND maintainability

## Implementation Patterns

### Pattern 1: Simple Reflection Loop
```
Generate → Reflect → [Good enough?]
                      ├─→ NO: Generate (with feedback)
                      └─→ YES: Done
```

### Pattern 2: Structured Reflection
```
Generate → Reflect (with criteria) → Score each criterion
                                   → Improve lowest scores
```

### Pattern 3: Reflection with Tools
```
Generate (using tools) → Reflect → Improve (using tools)
```

### Pattern 4: Multi-Agent Reflection
```
Generator Agent → Critic Agent → Generator (improved)
```

## Example Reflection Criteria

### For Code Generation:
- **Correctness**: Does it work?
- **Efficiency**: Is it optimized?
- **Readability**: Is it clear?
- **Error Handling**: Does it handle errors?
- **Documentation**: Are there comments/docstrings?

### For Essay Writing:
- **Thesis Clarity**: Is the main argument clear?
- **Evidence**: Is it well-supported?
- **Structure**: Is it well-organized?
- **Grammar**: Are there errors?
- **Engagement**: Is it interesting?

### For Data Analysis:
- **Accuracy**: Are calculations correct?
- **Completeness**: All relevant metrics?
- **Insights**: Meaningful conclusions?
- **Visualization**: Clear charts/tables?
- **Actionability**: Clear recommendations?

## Benefits

✅ **Higher Quality**: Iterative refinement improves output
✅ **Self-Correcting**: Catches its own mistakes
✅ **No Human Needed**: Autonomous improvement
✅ **Systematic**: Structured criteria ensure consistency
✅ **Transparent**: Can see the improvement process
✅ **Versatile**: Works for many types of content

## Challenges

⚠️ **Cost**: Multiple LLM calls per task
⚠️ **Time**: Iterations take time
⚠️ **Diminishing Returns**: May plateau after a few iterations
⚠️ **Over-Refinement**: Might change things that were already good
⚠️ **Consistency**: Critique quality varies

## Best Practices

1. **Clear Criteria**: Define what "good" means
2. **Structured Feedback**: Use Pydantic for consistency
3. **Iteration Limits**: Prevent infinite loops (3-5 iterations typically)
4. **Quality Threshold**: Define "good enough" clearly
5. **Preserve Good Parts**: Don't discard what works
6. **Targeted Improvements**: Address specific issues
7. **Track Progress**: Monitor quality scores across iterations

## Advanced Techniques

### External Reflection
Use tools to validate:
```python
Generate code → Run tests → Reflect on failures → Fix code
```

### Multi-Perspective Reflection
Different reflectors for different aspects:
```python
Generate → Technical Reviewer → Style Reviewer → Content Reviewer
```

### Comparative Reflection
Generate multiple versions and compare:
```python
Generate v1 → Generate v2 → Reflect on both → Pick best elements
```

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[reflection_agent.ipynb](./reflection_agent.ipynb)** notebook in this directory.

The notebook includes:
- Complete Reflection agent implementation
- Structured reflection schema with Pydantic
- Iterative improvement examples
- Quality tracking across iterations
- Multiple use cases (code generation, writing, data analysis)
- Tool integration in reflection loop

---

**Previous Chapter**: [Chapter 13 - Plan-and-Execute Agent](../13-Plan-and-Execute%20Agent/)

**Note**: Reflection is perfect when quality is paramount. It trades speed and cost for significantly better outputs through systematic self-improvement!
