# Capitolo 6: Tool calling automatico

Nel [capitolo 5](../05-tool-calling-di-base/) hai creato dei tool e li hai eseguiti a mano. Per ogni risposta del modello dovevi:

1. controllare se il modello voleva chiamare un tool
2. eseguire il tool
3. rimandare il risultato al modello
4. chiamare di nuovo il modello per avere la risposta finale

Con un solo tool è fattibile. Con più tool, o con calcoli in più passi, diventa noioso e facile da sbagliare.

In questo capitolo integri i tool direttamente nel grafo. Il grafo li esegue da solo, tutte le volte che servono: questo è il primo vero agente del corso.

## Cosa imparerai

Alla fine del capitolo saprai:

- riconoscere il ciclo dell'agente: pensa → agisci → pensa
- usare il nodo già pronto `ToolNode` per eseguire i tool in automatico
- scrivere un arco condizionale che controlla se il modello ha chiesto dei tool, e usare `toolsCondition` che fa lo stesso
- costruire un agente che usa i tool senza interventi manuali
- seguire l'esecuzione dell'agente passo per passo con `graph.stream()`

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/06-tool-calling-automatico/esempi/01-tool-node.ts
npx tsx --env-file=.env chapters/06-tool-calling-automatico/esempi/02-run-agent.ts
npx tsx --env-file=.env chapters/06-tool-calling-automatico/esempi/03-stream-agent.ts
```

Il primo esempio non chiama nessun modello e non serve una API key. Gli altri due chiamano Claude: copia `.env.example` in `.env` e inserisci la tua API key.

| File | Contenuto |
|---|---|
| [calculator-tools.ts](./esempi/calculator-tools.ts) | I tre tool della calcolatrice: `multiply`, `add` e `divide` |
| [calculator-agent.ts](./esempi/calculator-agent.ts) | Il modello, il nodo `chatbot` e il grafo dell'agente. Gli esempi 2 e 3 lo importano |
| [01-tool-node.ts](./esempi/01-tool-node.ts) | `ToolNode` e la funzione di routing, provati senza modello |
| [02-run-agent.ts](./esempi/02-run-agent.ts) | Esegue l'agente su tre domande e mostra tutti i messaggi scambiati |
| [03-stream-agent.ts](./esempi/03-stream-agent.ts) | Segue l'esecuzione dell'agente passo per passo con lo streaming |

## Dal tool calling manuale a quello automatico

Nel capitolo 5 il codice era più o meno questo:

```ts
const response = await llmWithTools.invoke(messages);

if (response.tool_calls?.length) {
  // Find each tool, run it, append a ToolMessage with the result,
  // then call the model again. And again, if it asks for more tools.
}
```

I problemi:

- serve molto codice ripetitivo
- è facile sbagliare, per esempio dimenticare un risultato
- gestire più chiamate a tool nella stessa risposta è scomodo
- se il modello chiede altri tool dopo aver letto i risultati, serve un ciclo scritto a mano

In questo capitolo lo stesso lavoro diventa una sola chiamata:

```ts
const result = await graph.invoke({
  messages: [{ role: "user", content: "What is 25 multiplied by 4?" }],
});
```

Il grafo chiama il modello, esegue i tool richiesti, gli rimanda i risultati e si ferma quando il modello ha la risposta finale.

## Il ciclo dell'agente

Il grafo che costruiamo realizza lo schema classico di un agente, il **ciclo dell'agente** (in inglese _agent loop_):

```text
until the model is done:
  1. Think: the model reads the conversation and decides what to do
  2. Act:   if it asked for tools, run them and add the results to the conversation
  3. Go back to step 1
  4. Done:  the model answers without asking for tools
```

In LangGraph il ciclo è fatto di due nodi e due archi:

```mermaid
graph LR
  START([START]) --> chatbot
  chatbot -.-> tools
  chatbot -.-> END([END])
  tools --> chatbot
```

- **`chatbot`** chiama il modello. Il modello risponde con del testo oppure chiede uno o più tool.
- Dopo `chatbot` c'è un **arco condizionale**: se il modello ha chiesto dei tool, si va a `tools`; altrimenti si termina.
- **`tools`** esegue i tool richiesti e aggiunge i risultati allo stato.
- L'arco normale da `tools` a `chatbot` **chiude il ciclo**: il modello legge i risultati e decide di nuovo.

Il ciclo può girare tutte le volte che servono. È questo che permette all'agente di risolvere problemi in più passi.

Costruiamo l'agente un pezzo alla volta: è un agente calcolatrice, che sa moltiplicare, sommare e dividere.

## Passo 1: i tool

I tool sono in [calculator-tools.ts](./esempi/calculator-tools.ts) e si creano come nel capitolo 5, con `tool()` e uno schema Zod:

```ts
export const divide = tool(
  ({ a, b }) => {
    if (b === 0) {
      return "Error: Cannot divide by zero";
    }
    return a / b;
  },
  {
    name: "divide",
    description: "Divide two numbers. Returns the result of a divided by b.",
    schema: z.object({
      a: z.number().describe("Numerator"),
      b: z.number().describe("Denominator"),
    }),
  },
);

export const tools = [multiply, add, divide];
```

Il modello vede solo il nome, la descrizione e lo schema, con le descrizioni dei singoli argomenti. Se il divisore è zero, `divide` restituisce un messaggio di errore invece di lanciare un'eccezione: così il modello lo legge e può spiegarlo all'utente.

I tool stanno in un file a parte perché l'esempio 1 li usa senza creare il modello, e quindi senza API key.

## Passo 2: lo stato

Lo stato dell'agente è la conversazione. Non serve definirlo: usiamo `MessagesAnnotation`, che ha un solo campo, `messages`.

Il campo `messages` ha un _reducer_ che **aggiunge** i nuovi messaggi a quelli che ci sono già, invece di sostituirli. Così ogni nodo restituisce solo i messaggi nuovi, e la conversazione cresce a ogni passo. Il reducer accetta anche oggetti semplici come `{ role: "user", content: "..." }` e li converte nei messaggi di LangChain (qui, un `HumanMessage`).

## Passo 3: il nodo chatbot

Il nodo `chatbot`, in [calculator-agent.ts](./esempi/calculator-agent.ts), chiama il modello con tutta la conversazione:

```ts
const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
const llmWithTools = llm.bindTools(tools);

async function chatbot(state: State): Promise<Update> {
  const response = await llmWithTools.invoke(state.messages);
  return { messages: [response] };
}
```

Con `bindTools` il modello conosce i tool. La sua risposta è un `AIMessage` che può:

1. contenere solo testo, se il modello sa già rispondere
2. contenere delle chiamate a tool nel campo `tool_calls`, se il modello ha bisogno di un tool

## Passo 4: ToolNode

Per eseguire i tool non scriviamo un nodo nostro: usiamo `ToolNode`, un nodo già pronto di `@langchain/langgraph/prebuilt`.

```ts
new ToolNode(tools)
```

Quando il grafo lo esegue, `ToolNode`:

1. prende l'ultimo `AIMessage` della conversazione
2. per ogni chiamata in `tool_calls`, trova il tool con quel nome e lo esegue con gli argomenti indicati; se le chiamate sono più di una, le esegue in parallelo
3. crea un `ToolMessage` per ogni chiamata, con il risultato e lo stesso `tool_call_id` della chiamata
4. restituisce i `ToolMessage` come aggiornamento dello stato: `{ messages: [...] }`

Se il risultato non è una stringa, `ToolNode` lo converte in JSON: il numero `100` diventa il testo `"100"`. Se un tool non esiste, riceve argomenti che non rispettano lo schema o lancia un'eccezione, `ToolNode` di solito non si ferma: restituisce un `ToolMessage` con l'errore, così il modello può correggersi. La gestione degli errori è uno dei temi del [capitolo 7](../07-pattern-avanzati-di-toolnode/).

[01-tool-node.ts](./esempi/01-tool-node.ts) prova `ToolNode` senza modello. Scrive a mano un `AIMessage` con tre chiamate, come farebbe il modello, e lo passa al nodo:

```ts
const aiMessage = new AIMessage({
  content: "",
  tool_calls: [
    { id: "call_1", name: "multiply", args: { a: 25, b: 4 }, type: "tool_call" },
    { id: "call_2", name: "add", args: { a: 10, b: 5 }, type: "tool_call" },
    { id: "call_3", name: "divide", args: { a: 1, b: 0 }, type: "tool_call" },
  ],
});
```

L'output mostra un `ToolMessage` per ogni chiamata:

```text
ToolNode output: one ToolMessage per tool call
  call_1 | multiply → 100
  call_2 | add → 15
  call_3 | divide → Error: Cannot divide by zero
```

## Passo 5: la funzione di routing

Ora serve l'arco condizionale che hai visto nel [capitolo 3](../03-archi-condizionali/). Dopo `chatbot`, la funzione di routing guarda l'ultimo messaggio:

- se è un `AIMessage` con delle chiamate a tool, va al nodo `"tools"`
- altrimenti il modello ha dato la risposta finale, e il grafo termina

```ts
function routeTools(state: State): "tools" | typeof END {
  const lastMessage = state.messages.at(-1);

  if (lastMessage && AIMessage.isInstance(lastMessage) && lastMessage.tool_calls?.length) {
    return "tools";
  }
  return END;
}
```

`AIMessage.isInstance` controlla che il messaggio sia un `AIMessage`. Dopo il controllo, TypeScript sa che il messaggio ha il campo `tool_calls`.

Questa funzione è così comune che LangGraph la offre già pronta: si chiama `toolsCondition` ed è in `@langchain/langgraph/prebuilt`, come `ToolNode`. Restituisce anche lei `"tools"` oppure `END`. L'esempio 1 chiama entrambe le funzioni sugli stessi due stati e ottiene le stesse risposte:

```text
Routing decisions:
  Last message asks for tools
    routeTools:     tools
    toolsCondition: tools
  Last message is a final answer
    routeTools:     __end__
    toolsCondition: __end__
```

Nell'agente usiamo `toolsCondition`. Restituisce sempre la stringa `"tools"`, quindi il nodo con `ToolNode` deve chiamarsi proprio `tools`.

## Passo 6: il grafo

Mettiamo insieme i pezzi:

```ts
export const graph = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  .addNode("tools", new ToolNode(tools))
  .addEdge(START, "chatbot")
  .addConditionalEdges("chatbot", toolsCondition, ["tools", END])
  .addEdge("tools", "chatbot")
  .compile();
```

Gli stessi tool vanno in due posti: a `bindTools`, perché il modello sappia che esistono, e a `ToolNode`, perché il grafo li sappia eseguire.

L'ultimo arco, da `tools` a `chatbot`, è quello che crea il ciclo.

## Esempio 2: eseguire l'agente

[02-run-agent.ts](./esempi/02-run-agent.ts) fa tre domande all'agente. Per ciascuna chiama `graph.invoke()` una sola volta, poi stampa tutti i messaggi dello stato finale e la risposta.

- **_"What is 25 multiplied by 4?"_**: il modello chiama `multiply`, `ToolNode` lo esegue, il modello legge `100` e risponde. Il ciclo gira una volta.
- **_"What is (10 + 5) multiplied by 3?"_**: il modello non può chiedere la moltiplicazione prima di avere il risultato della somma. Di solito chiama `add`, legge `15`, poi chiama `multiply`: il ciclo gira due volte.
- **_"What is the capital of France?"_**: non serve nessun tool. Il modello risponde subito, `toolsCondition` restituisce `END` e lo stato finale ha solo due messaggi, la domanda e la risposta.

Per la seconda domanda l'output sarà simile a questo:

```text
What happened (6 messages):
  [human] What is (10 + 5) multiplied by 3?
  [ai] calls add({"a":10,"b":5})
  [tool] add → 15
  [ai] calls multiply({"a":15,"b":3})
  [tool] multiply → 45
  [ai] (10 + 5) multiplied by 3 equals 45.
```

Le scelte e le parole del modello possono cambiare da un'esecuzione all'altra.

## Esempio 3: seguire l'agente con lo streaming

`graph.invoke()` restituisce solo lo stato finale. Per vedere ogni passo mentre succede, usa `graph.stream()`:

```ts
const stream = await graph.stream(
  { messages: [{ role: "user", content: question }] },
  { streamMode: "updates" },
);

for await (const chunk of stream) {
  for (const [nodeName, update] of Object.entries(chunk)) {
    // ...
  }
}
```

`graph.stream()` restituisce una promise: prima la attendi con `await`, poi leggi i pezzi con `for await`. Con `streamMode: "updates"` ogni pezzo è un oggetto con una sola chiave, il nome del nodo appena eseguito, e come valore l'aggiornamento che il nodo ha restituito.

In [03-stream-agent.ts](./esempi/03-stream-agent.ts) chiediamo _"Calculate 100 divided by 4, then add 10 to the result"_. L'output alterna i due nodi finché il modello non ha la risposta, più o meno così:

```text
Step 1: chatbot
  [ai] calls divide({"a":100,"b":4})

Step 2: tools
  [tool] divide → 25

Step 3: chatbot
  [ai] calls add({"a":25,"b":10})

Step 4: tools
  [tool] add → 35

Step 5: chatbot
  [ai] 100 divided by 4 is 25, and adding 10 gives 35.
```

### Le modalità di streaming

`streamMode` decide cosa contiene ogni pezzo. Le modalità principali sono:

| Modalità | Cosa ricevi |
|---|---|
| `"updates"` | Per ogni nodo eseguito, l'aggiornamento che ha restituito: `{ chatbot: { messages: [...] } }` |
| `"values"` | Lo stato completo dopo ogni passo, a partire dall'input |
| `"messages"` | I messaggi prodotti dentro i nodi, un pezzo alla volta: con un modello, i token man mano che arrivano |
| `"debug"` | Eventi dettagliati sull'esecuzione di ogni passo, utili per il debug |
| `"custom"` | I dati che scrivi tu dai nodi |

Per un grafo compilato da uno `StateGraph`, se non passi `streamMode` vale `"updates"`. Puoi anche chiedere più modalità insieme, con un array: `streamMode: ["updates", "debug"]`. In quel caso ogni pezzo è una coppia `[modalità, dati]`.

## Quante volte può girare il ciclo

Se il modello continuasse a chiedere tool all'infinito, il ciclo non finirebbe mai. Per evitarlo, LangGraph conta i passi; in questo grafo, ogni esecuzione di un nodo è un passo. Dopo 25 passi il grafo si ferma con un `GraphRecursionError`.

Puoi cambiare il limite con l'opzione `recursionLimit`:

```ts
await graph.invoke(input, { recursionLimit: 50 });
```

Per una calcolatrice 25 passi bastano e avanzano: ogni giro del ciclo ne usa due, uno per `chatbot` e uno per `tools`.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Ciclo dell'agente | Pensa (modello) → agisci (tool) → pensa, finché il modello non ha la risposta | L'arco `tools → chatbot` |
| `bindTools` | Fa conoscere i tool al modello | `llm.bindTools(tools)` |
| `MessagesAnnotation` | Uno stato con la sola conversazione; i nuovi messaggi si aggiungono | `new StateGraph(MessagesAnnotation)` |
| `ToolNode` | Esegue le chiamate dell'ultimo `AIMessage` e aggiunge un `ToolMessage` per ciascuna | `new ToolNode(tools)` |
| `toolsCondition` | Va a `"tools"` se ci sono chiamate a tool, altrimenti a `END` | `.addConditionalEdges("chatbot", toolsCondition, ["tools", END])` |
| Streaming | Mostra i passi mentre succedono | `await graph.stream(input, { streamMode: "updates" })` |
| Limite di passi | Ferma un ciclo che non finisce | `{ recursionLimit: 50 }` |

La forma del grafo da ricordare:

```mermaid
graph LR
  START([START]) --> chatbot
  chatbot -.-> tools
  chatbot -.-> END([END])
  tools --> chatbot
```

## Prossimi passi

Hai costruito il tuo primo agente: un grafo che decide da solo quali tool usare e quante volte.

Nel prossimo capitolo approfondirai `ToolNode`:

- cosa fa dietro le quinte
- come dividere i tool tra più `ToolNode`
- come gestire gli errori dei tool
- come aggiungere log e controlli per usare l'agente in produzione

---

**Capitolo precedente**: [Capitolo 5 - Tool calling di base](../05-tool-calling-di-base/)
**Capitolo successivo**: [Capitolo 7 - Pattern avanzati di ToolNode](../07-pattern-avanzati-di-toolnode/): i pattern per agenti pronti per la produzione.
