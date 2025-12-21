# Chapter 2: Building Simple Workflow Graphs

## What You'll Learn

In this chapter, you'll learn the fundamental building blocks of LangGraph by understanding how to create basic workflows without any AI components. This chapter focuses purely on graph mechanics - how to connect nodes with edges and manage state flow.

By the end of this chapter, you'll be able to:
- Create a StateGraph and define state structures using TypedDict
- Write node functions that read from and update state
- Connect nodes using edges to create linear workflows
- Execute graphs and understand how state flows through the workflow
- Trace state evolution as it passes through multiple nodes

## Key Concepts

### 1. **StateGraph**
A graph where each node can read and modify a shared state. Think of it as an assembly line where state is the product being built, nodes are workstations that modify the product, and edges are conveyor belts moving the product between workstations.

### 2. **State (TypedDict)**
A Python dictionary with type annotations that defines what data flows through your graph. Each field has a specified type, ensuring type safety throughout your workflow.

### 3. **Nodes**
Functions that receive the current state, perform work, and return partial updates. Nodes only return the fields they want to update - the graph automatically merges these updates into the existing state.

### 4. **Edges**
Connections that define execution order. Normal edges always go from Node A to Node B in a deterministic way.

### 5. **START and END**
Special constants representing the entry and exit points of your graph.

### 6. **State Merging**
When a node returns updates, the graph merges them with existing state rather than replacing it entirely. This allows each node to contribute incrementally to the final result.

## Example Workflow

The chapter demonstrates a 3-step article processing workflow:

```
START → extract_info → analyze_content → generate_summary → END
```

Each node reads from state, performs processing (word count, topic detection, summary generation), and returns updates that accumulate in the state.

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[workflow_graphs.ipynb](./workflow_graphs.ipynb)** notebook in this directory.

The notebook includes:
- Step-by-step graph construction
- Multiple test examples with different article types
- State evolution visualization
- Comprehensive explanations of each concept

---

**Next Chapter**: [Chapter 3 - Conditional Edges](../03-Conditional%20Edges/) - Learn how to add branching logic to your workflows.
