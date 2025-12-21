# Build AI Agents From Scratch

Learn to build AI Agents from scratch using LangGraph and LangChain. This comprehensive tutorial series takes you from basic concepts to building autonomous AI agents with tools, memory, and complex workflows.

## 📚 What You'll Learn

- ✅ Core LangGraph concepts and patterns
- ✅ Building sequential and conditional workflows
- ✅ Integrating LLMs into graph workflows
- ✅ Creating and using tools to extend LLM capabilities
- ✅ Automated tool-calling agents
- ✅ State management and data flow
- ✅ Conditional routing and decision-making
- ✅ Multi-step AI workflows
- ✅ Effective prompting techniques for better LLM responses
- ✅ Getting structured, type-safe JSON output from LLMs

## 📖 Tutorial Chapters

This repository is organized as a progressive tutorial series. Each chapter builds on the previous one, teaching you the fundamental concepts needed to build AI agents.

### [Chapter 1: Introduction To Gen AI](./chapters/01-Introduction%20To%20Gen%20AI/)
**Foundations of GenAI concepts**

Learn the fundamental concepts:
- What are LLMs and how they work
- AI Agents and their architecture
- Retrieval Augmented Generation (RAG)
- Sessions and Memory (Short-term vs Long-term)
- Tools and their role in AI systems
- Human In The Loop patterns

📓 **Notebook**: [hello_world_langgraph.ipynb](./chapters/01-Introduction%20To%20Gen%20AI/hello_world_langgraph.ipynb)

---

### [Chapter 2: Building Simple Workflow Graphs](./chapters/02-Building%20Simple%20Workflow%20Graphs/)
**Master the basics of LangGraph**

Learn to build workflows without AI:
- StateGraph and state management
- Creating nodes and connecting them with edges
- Understanding state flow and merging
- Building linear workflows
- Execution and debugging

📓 **Notebook**: [workflow_graphs.ipynb](./chapters/02-Building%20Simple%20Workflow%20Graphs/workflow_graphs.ipynb)

**Example**: Article processing workflow with 3 steps

---

### [Chapter 3: Conditional Edges](./chapters/03-Conditional%20Edges/)
**Add branching logic to your workflows**

Learn to create decision-driven workflows:
- Conditional edges vs normal edges
- Writing routing functions
- Multi-way branching (2, 3, or more paths)
- State-based decision making
- Path mappings

📓 **Notebook**: [conditional_edges.ipynb](./chapters/03-Conditional%20Edges/conditional_edges.ipynb)

**Examples**:
- Request priority router (2 paths)
- Content moderation system (3 paths)

---

### [Chapter 4: Calling LLMs in Graphs](./chapters/04-Calling%20LLMs%20in%20Graphs/)
**Integrate AI into your workflows**

Learn to use LLMs within graphs:
- Initializing and configuring LLM instances
- Calling LLMs from nodes
- Chaining multiple LLM calls
- LLM-driven conditional routing
- Prompt structuring and response validation

📓 **Notebook**: [llm_in_graphs.ipynb](./chapters/04-Calling%20LLMs%20in%20Graphs/llm_in_graphs.ipynb)

**Examples**:
- Blog generation with multiple LLM calls
- Support ticket classifier with LLM-driven routing

---

### [Chapter 5: Simple Tool Calling](./chapters/05-Simple%20Tool%20Calling/)
**Extend LLM capabilities with tools**

Learn the different ways to create tools:
- `@tool` decorator for simple functions
- `StructuredTool.from_function()` for custom metadata
- Custom `BaseTool` classes for complex tools
- Pydantic models for input validation
- Binding tools to LLMs
- Manual tool execution

📓 **Notebook**: [creating_tools.ipynb](./chapters/05-Simple%20Tool%20Calling/creating_tools.ipynb)

**Examples**: Calculator, weather, trip planner, search, and booking tools

---

### [Chapter 6: Automated Tool Calling](./chapters/06-Automated%20Tool%20Calling/)
**Build autonomous AI agents**

Learn to automate tool execution in graphs:
- The agent loop pattern (Think → Act → Think)
- Using `ToolNode` for automatic execution
- Conditional routing for tool calls
- Building autonomous agents
- Streaming and debugging agent execution

📓 **Notebook**: [automated_tool_calling.ipynb](./chapters/06-Automated%20Tool%20Calling/automated_tool_calling.ipynb)

**Example**: Calculator agent with automated tool execution

---

### [Chapter 7: Advanced ToolNode Patterns](./chapters/07-Advanced%20ToolNode%20Patterns/)
**Master advanced tool calling patterns**

Learn sophisticated ToolNode techniques:
- Understanding ToolNode internals
- Multiple ToolNodes for different tool categories
- Custom error handling and fallback mechanisms
- Implementing custom ToolNode logic
- Building production-ready agents
- Complex multi-step tool chains

📓 **Notebook**: [advanced_toolnode.ipynb](./chapters/07-Advanced%20ToolNode%20Patterns/advanced_toolnode.ipynb)

**Examples**:
- Research assistant with categorized tools
- Error-handling tool execution
- Data analysis agent with multiple tools

---

### [Chapter 8: Command Pattern for Routing](./chapters/08-Command%20Pattern%20for%20Routing/)
**Alternative routing approach to conditional edges**

Learn the Command pattern for explicit routing:
- Understanding Command vs conditional edges
- Self-routing nodes that specify next steps
- Using Command for early termination
- LLM-driven Command routing
- When to use each routing approach
- Mixing Command and conditional edges

📓 **Notebook**: [command_routing.ipynb](./chapters/08-Command%20Pattern%20for%20Routing/command_routing.ipynb)

**Examples**:
- Content moderation with Command
- LLM-driven support ticket router
- Validation workflow with early exit

---

### [Chapter 9: Prompting Techniques](./chapters/09-Prompting%20Techniques/)
**Master fundamental prompting patterns**

Learn essential techniques for effective LLM communication:
- Zero-shot vs few-shot prompting
- System vs user messages for structured conversations
- Chain-of-thought (CoT) prompting for complex reasoning
- Prompt templates for reusable, consistent prompts
- When to use each technique
- Combining techniques for better results

📓 **Notebook**: [prompting_techniques.ipynb](./chapters/09-Prompting%20Techniques/prompting_techniques.ipynb)

**Examples**:
- Sentiment analysis with zero-shot and few-shot
- Customer support and technical expert agents
- Math problem solving with CoT
- Email generation with templates

---

### [Chapter 10: Structured Output](./chapters/10-Structured%20Output/)
**Get consistent, typed JSON responses from LLMs**

Learn to get structured data instead of free-form text:
- Why structured output is critical for production agents
- Pydantic models for defining schemas
- Using `with_structured_output()` for typed responses
- Different field types (strings, numbers, lists, nested objects)
- Literal types for constrained choices (enums)
- Integrating structured output in LangGraph workflows
- Error handling and validation

📓 **Notebook**: [structured_output.ipynb](./chapters/10-Structured%20Output/structured_output.ipynb)

**Examples**:
- User profile extraction pipeline
- Sales data analysis with structured insights
- Email classification with conditional routing
- Multi-step workflows with typed data flow

---

## 🚀 Getting Started

### Prerequisites

- Python 3.10+
- Basic understanding of Python
- An Anthropic API key (get one at [console.anthropic.com](https://console.anthropic.com/))

### Installation

1. Clone this repository:
```bash
git clone https://github.com/yourusername/build-ai-agents-from-scratch.git
cd build-ai-agents-from-scratch
```

2. Install dependencies:
```bash
pip install langgraph langchain-anthropic langchain-core
```

3. Set up your API key:
```bash
# Linux/Mac
export ANTHROPIC_API_KEY='your-api-key-here'

# Windows
set ANTHROPIC_API_KEY=your-api-key-here
```

### Running the Examples

Each chapter contains Jupyter notebooks with complete, runnable code:

```bash
# Navigate to a chapter
cd chapters/02-Building\ Simple\ Workflow\ Graphs/

# Launch Jupyter
jupyter notebook workflow_graphs.ipynb
```

Or run the Python examples directly:
```bash
cd chapters/01-Introduction\ To\ Gen\ AI/examples/
python single_turn_conversation.py
```

## 📁 Repository Structure

```
build-ai-agents-from-scratch/
├── chapters/
│   ├── 01-Introduction To Gen AI/
│   │   ├── README.md
│   │   ├── hello_world_langgraph.ipynb
│   │   └── examples/
│   │       ├── single_turn_conversation.py
│   │       └── multi_turn_conversation.py
│   ├── 02-Building Simple Workflow Graphs/
│   │   ├── README.md
│   │   └── workflow_graphs.ipynb
│   ├── 03-Conditional Edges/
│   │   ├── README.md
│   │   └── conditional_edges.ipynb
│   ├── 04-Calling LLMs in Graphs/
│   │   ├── README.md
│   │   └── llm_in_graphs.ipynb
│   ├── 05-Simple Tool Calling/
│   │   ├── README.md
│   │   └── creating_tools.ipynb
│   ├── 06-Automated Tool Calling/
│   │   ├── README.md
│   │   └── automated_tool_calling.ipynb
│   ├── 07-Advanced ToolNode Patterns/
│   │   ├── README.md
│   │   └── advanced_toolnode.ipynb
│   ├── 08-Command Pattern for Routing/
│   │   ├── README.md
│   │   └── command_routing.ipynb
│   ├── 09-Prompting Techniques/
│   │   ├── README.md
│   │   └── prompting_techniques.ipynb
│   └── 10-Structured Output/
│       ├── README.md
│       └── structured_output.ipynb
└── README.md
```

## 🎯 Learning Path

**Recommended Order:**
1. Start with **Chapter 1** to understand GenAI fundamentals
2. Progress through **Chapters 2-3** to master graph mechanics and routing
3. Learn to integrate AI in **Chapter 4**
4. Extend capabilities with tools in **Chapters 5-6**
5. Master advanced patterns in **Chapter 7** for production-ready agents
6. Learn alternative routing with **Chapter 8** (Command pattern)
7. Master prompting techniques in **Chapter 9** for effective LLM communication
8. Get structured, typed responses in **Chapter 10** for production reliability

Each chapter builds on previous concepts, so following the order is recommended for beginners.

**Note**: Chapter 8 presents an alternative to Chapter 3's conditional edges - you can use either approach based on your needs!

## 🤝 Contributing

Contributions are welcome! If you find issues or have suggestions for improvements:
1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

Built with:
- [LangGraph](https://github.com/langchain-ai/langgraph) - Framework for building agent workflows
- [LangChain](https://github.com/langchain-ai/langchain) - LLM application framework
- [Anthropic Claude](https://www.anthropic.com/claude) - Advanced language model

---

**Ready to start building AI agents?** Begin with [Chapter 1: Introduction To Gen AI](./chapters/01-Introduction%20To%20Gen%20AI/) →
