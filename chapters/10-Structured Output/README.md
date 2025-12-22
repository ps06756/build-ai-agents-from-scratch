# Chapter 10: Structured Output

## What You'll Learn

By default, LLMs return free-form text responses. While this flexibility is powerful for conversations, it creates serious challenges when building production applications that need to process, store, or make decisions based on LLM outputs.

**Structured output** solves this by constraining the LLM to return data in a predefined schema (like JSON with specific fields and types), ensuring you get consistent, parseable, type-safe data every time.

By the end of this chapter, you'll be able to:
- Understand why structured output is critical for production AI agents
- Define schemas using Pydantic models
- Use `with_structured_output()` to get typed responses
- Integrate structured output into LangGraph workflows
- Handle different data types (strings, numbers, booleans, lists, nested objects)
- Use enums with Literal types for constrained choices
- Implement error handling for validation failures
- Build routing logic based on structured classifications

## Why Structured Output? The Problem It Solves

### The Problem: Unstructured Text is Hard to Work With

When you ask an LLM to extract information or classify data, it returns a string:

```python
response = llm.invoke("Extract name and email from: 'Hi, I'm John (john@email.com)'")
# Returns: "The name is John and the email is john@email.com"
# OR: "Name: John\nEmail: john@email.com"
# OR: '{"name": "John", "email": "john@email.com"}'  # Still a string!
```

**Problems with this approach:**

1. **Inconsistent Format**: Response format varies between calls
   - Sometimes "Name: X", sometimes "The name is X"
   - No guarantee of structure

2. **Manual Parsing Required**: You must write parsing code
   ```python
   # Fragile parsing code
   if "Name:" in response:
       name = response.split("Name:")[1].split("\n")[0]
   # Breaks if format changes!
   ```

3. **No Type Safety**: Everything is a string
   ```python
   age = "25"  # String, not integer
   price = "$19.99"  # Need to strip $ and convert
   ```

4. **Error Prone**: Missing fields, typos, unexpected formats
   - LLM might forget a field
   - Field names might have typos
   - Can't guarantee all required fields are present

5. **Hard to Validate**: No automatic validation
   - Age could be negative or "abc"
   - Email might not be valid format
   - Must write validation code manually

6. **Difficult to Use in Code**: Can't access fields directly
   ```python
   # Can't do this with text:
   user.name  # ❌ String has no 'name' attribute
   user.age > 18  # ❌ Can't compare
   ```

### The Solution: Structured Output with Schemas

Define exactly what you want using a **Pydantic model**:

```python
class UserInfo(BaseModel):
    name: str
    email: str
    age: int

llm_structured = llm.with_structured_output(UserInfo)
result = llm_structured.invoke("Hi, I'm John (john@email.com), 25 years old")

# Now you get:
result.name   # "John" - direct access!
result.email  # "john@email.com"
result.age    # 25 - actual integer!
```

**Benefits:**

✅ **Guaranteed Structure**: Always get the same format
✅ **Automatic Parsing**: No parsing code needed
✅ **Type Safety**: Fields have correct types (int, str, bool, etc.)
✅ **Validation**: Pydantic validates data automatically
✅ **Easy to Use**: Direct field access (`result.name`)
✅ **Consistent**: Same structure every time
✅ **Production Ready**: Can store in databases, pass to APIs

## Key Concepts

### 1. **Pydantic Models**

Pydantic models define the schema - the structure and types of data you expect.

**Basic Example:**
```python
from pydantic import BaseModel, Field

class Product(BaseModel):
    """A product in our catalog."""
    name: str = Field(description="Product name")
    price: float = Field(description="Price in USD")
    in_stock: bool = Field(description="Availability")
```

**Field Types:**
- `str` - Text
- `int` - Integers
- `float` - Decimal numbers
- `bool` - True/False
- `List[Type]` - Lists
- `Optional[Type]` - Optional fields
- `Literal["a", "b"]` - Enum/choices
- Nested models - Complex objects

### 2. **with_structured_output()**

The method that makes LLMs return structured data.

```python
# Create structured LLM
structured_llm = llm.with_structured_output(YourPydanticModel)

# Use it
result = structured_llm.invoke("Your prompt here")

# result is now an instance of YourPydanticModel
result.field_name  # Direct access!
```

### 3. **Field Descriptions**

Help the LLM understand what each field means:

```python
class Task(BaseModel):
    title: str = Field(description="Brief task description")
    priority: Literal["low", "medium", "high"] = Field(
        description="How urgent this task is"
    )
    due_date: Optional[str] = Field(
        description="Due date in YYYY-MM-DD format, if mentioned"
    )
```

Clear descriptions = better extraction!

### 4. **Optional Fields and Defaults**

Handle missing data gracefully:

```python
class Contact(BaseModel):
    name: str  # Required
    email: str  # Required
    phone: Optional[str] = None  # Optional - can be None
    country: str = "USA"  # Default value
```

### 5. **Enums with Literal**

Constrain choices to specific values:

```python
from typing import Literal

class Classification(BaseModel):
    category: Literal["technical", "billing", "general"]
    priority: Literal["low", "medium", "high", "urgent"]
```

LLM must choose from these exact values!

### 6. **Lists and Nested Objects**

Handle complex data structures:

```python
class Task(BaseModel):
    title: str
    done: bool

class TodoList(BaseModel):
    owner: str
    tasks: List[Task]  # List of Task objects

# Result:
# {
#   "owner": "John",
#   "tasks": [
#     {"title": "Buy milk", "done": false},
#     {"title": "Call mom", "done": true}
#   ]
# }
```

## Why This Matters for Production Agents

### 1. **Reliable Data Processing**
Without structured output, you need fragile parsing code:
```python
# Fragile ❌
text = llm.invoke("Classify this ticket")
if "urgent" in text.lower():
    priority = "urgent"
elif "high" in text.lower():
    priority = "high"
# What if LLM says "very important" instead?
```

With structured output:
```python
# Reliable ✅
class Classification(BaseModel):
    priority: Literal["urgent", "high", "medium", "low"]

result = structured_llm.invoke("Classify this ticket")
priority = result.priority  # Guaranteed to be one of the four values
```

### 2. **Database Integration**
Structured output maps directly to database schemas:
```python
# Get structured data from LLM
user = llm_structured.invoke(user_input)

# Insert directly into database
db.insert_user(
    name=user.name,
    email=user.email,
    age=user.age
)
```

### 3. **API Calls**
Many APIs require specific JSON formats:
```python
# LLM extracts order info as structured data
order = order_extractor.invoke(customer_message)

# Send directly to payment API
payment_api.process_payment({
    "amount": order.total,
    "currency": order.currency,
    "customer_id": order.customer_id
})
```

### 4. **Conditional Routing**
Make routing decisions based on typed fields:
```python
def route_ticket(state):
    classification = state["classification"]

    # Type-safe access
    if classification.priority == "urgent":
        return "urgent_handler"
    elif classification.category == "technical":
        return "tech_support"
    # etc.
```

### 5. **Validation and Error Prevention**
Pydantic validates automatically:
```python
class UserProfile(BaseModel):
    age: int = Field(ge=0, le=150)  # 0 <= age <= 150
    email: str = Field(pattern=r".*@.*")  # Must contain @

# Invalid data raises ValidationError
# Your code never sees bad data!
```

## Common Patterns

### Pattern 1: Extract-Transform-Load (ETL)

```
User Input (Text)
    ↓
Extract (Structured Output) → UserProfile object
    ↓
Transform (Process) → Enrich with recommendations
    ↓
Load (Save) → Database
```

### Pattern 2: Classify-Route

```
Input
    ↓
Classify (Structured Output) → Category + Priority
    ↓
Route (Based on structured fields)
    ├─→ Urgent Handler
    ├─→ Normal Handler
    └─→ Low Priority Queue
```

### Pattern 3: Multi-Step Analysis

```
Raw Data
    ↓
Extract Facts (Structured) → Structured facts
    ↓
Analyze (Structured) → Insights + Recommendations
    ↓
Report (Structured) → Final report object
```

### Pattern 4: Form Filling

```
User Message
    ↓
Extract Fields (Structured) → Partial form data
    ↓
Validate → Check required fields
    ↓
If incomplete → Ask for missing fields
If complete → Process form
```

## Variations and Options

### 1. **Simple Structured Output** (Most Common)
```python
llm_structured = llm.with_structured_output(MyModel)
result = llm_structured.invoke(messages)
```

### 2. **With include_raw** (Get both structured and original)
```python
llm_structured = llm.with_structured_output(
    MyModel,
    include_raw=True
)
result = llm_structured.invoke(messages)
# result.raw - original AI message
# result.parsed - structured output
```

### 3. **Multiple Schema Options** (LLM chooses which to use)
Useful when input could be different types:
```python
from typing import Union

# Define multiple possible schemas
class TechnicalIssue(BaseModel):
    type: Literal["technical"]
    error_code: str
    system: str

class BillingIssue(BaseModel):
    type: Literal["billing"]
    amount: float
    transaction_id: str

# LLM will choose appropriate schema
```

### 4. **With System Message** (Add context)
```python
structured_llm = llm.with_structured_output(MyModel)

result = structured_llm.invoke([
    SystemMessage(content="You are an expert data extractor."),
    HumanMessage(content=user_input)
])
```

## Integration with LangGraph

Structured output works seamlessly in LangGraph nodes:

```python
class State(TypedDict):
    raw_input: str
    extracted_data: Optional[MyModel]
    analysis: Optional[AnalysisResult]

def extract_node(state: State) -> State:
    extractor = llm.with_structured_output(MyModel)
    data = extractor.invoke(state["raw_input"])
    return {"extracted_data": data}

def analyze_node(state: State) -> State:
    analyzer = llm.with_structured_output(AnalysisResult)
    analysis = analyzer.invoke(f"Analyze: {state['extracted_data']}")
    return {"analysis": analysis}
```

This enables:
- Type-safe state updates
- Reliable data flow between nodes
- Easy routing based on structured fields
- Clean, maintainable code

## Best Practices

1. **Clear Descriptions**: Add descriptions to all fields
   ```python
   class Task(BaseModel):
       title: str = Field(description="Brief task description")
       # Not just: title: str
   ```

2. **Use Appropriate Types**: Match types to data
   ```python
   age: int  # Not str
   price: float  # Not str
   active: bool  # Not str
   ```

3. **Make Optional What Might Be Missing**:
   ```python
   phone: Optional[str] = None  # Might not be provided
   ```

4. **Use Literal for Fixed Choices**:
   ```python
   category: Literal["A", "B", "C"]  # Not str
   ```

5. **Add Validation Constraints**:
   ```python
   age: int = Field(ge=0, le=150)
   rating: float = Field(ge=1.0, le=5.0)
   ```

6. **Handle Errors**:
   ```python
   try:
       result = structured_llm.invoke(prompt)
   except ValidationError as e:
       # Handle invalid output
       logger.error(f"Invalid output: {e}")
   ```

7. **Document Your Models**:
   ```python
   class UserProfile(BaseModel):
       """User profile extracted from signup form.

       Used to create new user accounts in the database.
       """
   ```

## When to Use Structured Output

### Use Structured Output When:

✅ Extracting data from text (names, dates, prices, etc.)
✅ Classifying content (categories, sentiment, priority)
✅ Making routing decisions based on LLM analysis
✅ Integrating with databases or APIs
✅ Building multi-step workflows with typed data
✅ You need consistent, predictable output format
✅ Building production applications
✅ Data validation is important

### Plain Text is Fine When:

- Having conversational interactions
- Generating creative content
- Explanations and summaries for humans
- Output format doesn't need to be parsed

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[structured_output.ipynb](./structured_output.ipynb)** notebook in this directory.

The notebook includes:
- Before/after comparison showing the problem and solution
- Pydantic models with all field types
- Optional fields and defaults
- Literal enums for constrained choices
- Lists and nested objects
- Complete LangGraph workflows with structured output
- Conditional routing based on structured data
- Error handling examples
- Real-world patterns (ETL, classification, analysis)

---

**Previous Chapter**: [Chapter 9 - Prompting Techniques](../09-Prompting%20Techniques/)
**Next Chapter**: [Chapter 11 - Agentic Patterns](../11-Agentic%20Patterns/)

**Note**: Structured output is essential for building reliable, production-ready AI agents. Master it to create agents that integrate seamlessly with your applications!
