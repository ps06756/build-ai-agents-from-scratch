# Capitolo 12: Agente ReAct

ReAct (da _Reasoning + Acting_, cioè ragionare e agire) è uno dei pattern agentici più usati e più trasparenti. L'agente alterna due cose: decide quale passo fare, poi lo esegue con un tool. Guarda il risultato e decide il passo successivo, finché non ha abbastanza informazioni per rispondere.

In questo capitolo costruiamo un agente ReAct con LangGraph.js: un assistente di ricerca che sa fare calcoli, cercare informazioni e controllare il meteo.

## Cosa imparerai

Alla fine del capitolo saprai:

- spiegare come funziona il ciclo ReAct: decidere, agire, osservare, ripetere
- costruire un agente ReAct con un nodo di ragionamento, un nodo dei tool e un arco condizionale che li collega in un ciclo
- scrivere tool che restituiscono gli errori come testo, così l'agente può correggersi
- ricostruire la traccia di esecuzione dell'agente dai messaggi dello stato
- seguire il ciclo mentre gira, con `stream()`
- limitare il numero di passi, perché l'agente non giri all'infinito

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/12-agente-react/esempi/01-test-tools.ts
npx tsx --env-file=.env chapters/12-agente-react/esempi/02-run-react-agent.ts
npx tsx --env-file=.env chapters/12-agente-react/esempi/03-execution-trace.ts
npx tsx --env-file=.env chapters/12-agente-react/esempi/04-stream-react-loop.ts
```

Il primo esempio chiama i tool direttamente e non serve una API key. Gli altri chiamano Claude: copia `.env.example` in `.env` e inserisci la tua API key di Anthropic, che trovi su [console.anthropic.com](https://console.anthropic.com/).

| File | Contenuto |
|---|---|
| [tools.ts](./esempi/tools.ts) | I tre tool dell'agente: `calculator`, `web_search` e `get_weather`. Gli altri file lo importano |
| [react-agent.ts](./esempi/react-agent.ts) | Lo stato, i nodi, la funzione di routing e il grafo dell'agente |
| [trace.ts](./esempi/trace.ts) | Una funzione che stampa un messaggio come passo della traccia |
| [01-test-tools.ts](./esempi/01-test-tools.ts) | Chiama i tool senza modello, anche con espressioni non valide |
| [02-run-react-agent.ts](./esempi/02-run-react-agent.ts) | Esegue l'agente su tre domande, da uno a tre passi |
| [03-execution-trace.ts](./esempi/03-execution-trace.ts) | Ricostruisce la traccia di esecuzione dallo stato finale |
| [04-stream-react-loop.ts](./esempi/04-stream-react-loop.ts) | Segue il ciclo in streaming, con un limite al numero di passi |

## Cos'è ReAct

Un agente che si limita a ragionare può pensare al problema, ma non può raccogliere informazioni nuove. Un agente che si limita ad agire esegue i tool, ma non mostra perché sceglie un tool invece di un altro.

ReAct unisce le due cose, alternando:

1. **la decisione**: l'LLM stabilisce qual è il passo successivo
2. **l'azione** (_action_): l'LLM chiama un tool per raccogliere un'informazione o fare un'operazione
3. **l'osservazione** (_observation_): l'LLM riceve il risultato del tool
4. **la ripetizione**: si torna al punto 1, finché il compito non è completo

## Perché ReAct

### Un'esecuzione osservabile

Ogni passo dell'agente lascia una traccia: cosa ha deciso di fare, quale tool ha chiamato con quali argomenti, quale risultato ha ottenuto. Per esempio, alla domanda _"Calculate 15 * 23, then add 100 to the result"_ la traccia potrebbe essere questa:

```text
Status: I'll calculate 15 * 23 + 100.
Action: calculator({"expression":"15 * 23 + 100"})
Observation: Result: 445
Final answer: 15 × 23 = 345, and 345 + 100 = 445.
```

`Status` è una breve frase che il modello scrive per l'utente prima di chiamare un tool. Non è tutto il ragionamento interno del modello, ma basta per capire cosa sta facendo. La traccia vera e propria sono le azioni e le osservazioni.

Nella formulazione classica di ReAct, che hai visto nel [capitolo 11](../11-pattern-agentici/), questa riga si chiama `Thought` e contiene il ragionamento completo. Qui la chiamiamo `Status` perché chiediamo al modello solo una frase breve: il ragionamento completo è lungo e non è una traccia affidabile di come il modello decide, come abbiamo visto nel [capitolo 9](../09-tecniche-di-prompting/).

### Un'esecuzione spiegabile

- le chiamate ai tool e i loro risultati formano una traccia che puoi controllare
- per fare il debug ti basta guardare la traccia, senza indovinare cosa ha pensato il modello
- all'utente puoi mostrare una breve spiegazione, quando serve

### Un agente che si adatta

- l'agente decide il passo successivo in base a quello che ha appena osservato
- non segue un piano fisso
- se un tool restituisce un risultato inatteso, o un errore, può cambiare strada

## Il ciclo ReAct

```mermaid
graph TD
  START([START]) --> reasoning
  reasoning -.->|chiama dei tool| tools
  tools --> reasoning
  reasoning -.->|risposta finale| END([END])
```

Il nodo `reasoning` chiama l'LLM. Se l'LLM chiede di usare dei tool, il grafo passa al nodo `tools`, che li esegue e torna a `reasoning` con i risultati. Se l'LLM risponde senza chiamare tool, quella è la risposta finale e il grafo finisce.

## Concetti chiave

### 1. Decidere l'azione

L'LLM valuta quali informazioni gli servono e se per ottenerle deve usare un tool.

### 2. Scegliere il tool

In base alla conversazione e alle descrizioni dei tool, l'LLM sceglie:

- quale tool usare
- con quali argomenti
- quando fermarsi e dare la risposta finale

### 3. Integrare l'osservazione

Il risultato di un tool:

- viene aggiunto alla conversazione
- è disponibile al passo successivo
- influenza le azioni seguenti

### 4. Controllare le iterazioni

Il ciclo continua finché:

- l'agente non ha abbastanza informazioni
- il compito non è completo
- non si raggiunge il numero massimo di passi

## ReAct e gli altri pattern

| Aspetto | ReAct | Agente con tool semplice | Plan-and-Execute |
|---|---|---|---|
| **Pianificazione** | Un passo alla volta | Nessuna | Tutta all'inizio |
| **Trasparenza** | Molto alta | Bassa | Media |
| **Flessibilità** | Si adatta a ogni passo | Si adatta | Piano fisso |
| **Ragionamento** | Esplicito | Implicito | Nella fase di pianificazione |
| **Debug** | Facile | Difficile | Medio |

Plan-and-Execute (pianifica ed esegui) prepara prima un piano completo e poi lo esegue: lo vedremo nel [capitolo 13](../13-agente-piano-ed-esecuzione/).

## L'implementazione

Il grafo dell'agente è in [react-agent.ts](./esempi/react-agent.ts), i tool in [tools.ts](./esempi/tools.ts).

### Passo 1: i tool

L'agente ha tre tool:

- **`calculator`** valuta un'espressione matematica
- **`web_search`** cerca informazioni sul web
- **`get_weather`** restituisce il meteo di una città

`web_search` e `get_weather` sono finti: cercano la risposta in una piccola tabella scritta nel codice, così puoi provare l'agente senza registrarti ad altri servizi. In produzione chiameresti una API di ricerca e una del meteo.

Ogni tool si crea con `tool()`, passando la funzione e un oggetto con nome, descrizione e schema Zod degli argomenti. Il modello non vede il codice del tool: vede solo nome, descrizione e schema, e in base a questi decide quando usarlo e come.

```ts
export const calculator = tool(
  ({ expression }) => {
    try {
      const result: unknown = evaluate(expression);
      return `Result: ${format(result, { precision: 14, upperExp: 15 })}`;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return `Error: ${message}. Fix the expression and try again.`;
    }
  },
  {
    name: "calculator",
    description:
      "Evaluate a mathematical expression. Use this for any calculation. " +
      "Supports + - * / and parentheses, functions such as sqrt(x) and round(x, n), " +
      "and ^ for powers (write 2 ^ 10, not 2 ** 10).",
    schema: z.object({
      expression: z.string().describe('A mathematical expression to evaluate, e.g. "25 * 4 + 10"'),
    }),
  },
);
```

#### Perché non `eval`

L'originale Python calcolava l'espressione con `eval`. È una scelta pericolosa: l'espressione la scrive il modello, e il modello la ricava da testo che può arrivare dall'utente o da una pagina web. Con `eval`, chi controlla quel testo può far eseguire codice qualsiasi sulla tua macchina. In Python non basta neanche togliere le funzioni predefinite (`{"__builtins__": {}}`): esistono modi noti per aggirare questa protezione. In JavaScript vale lo stesso per `eval` e `new Function`.

`evaluate` di [mathjs](https://mathjs.org/) invece usa un proprio parser, che capisce solo numeri, operatori e funzioni matematiche. Un'espressione come `process.exit()` non esegue niente: dà l'errore `Undefined symbol process`.

mathjs scrive le potenze con `^`, non con `**` come JavaScript e Python. Per questo la descrizione del tool lo dice esplicitamente: altrimenti il modello userebbe la sintassi che conosce meglio.

#### Gli errori tornano al modello

Se l'espressione non è valida, `calculator` non lancia un'eccezione: restituisce l'errore come testo. Quel testo diventa un'osservazione come le altre, e al passo successivo il modello lo legge e può riprovare con un'espressione corretta. È proprio il ciclo ReAct: l'agente osserva il risultato di un'azione, anche se è un errore, e decide cosa fare.

[01-test-tools.ts](./esempi/01-test-tools.ts) chiama i tool direttamente, senza modello. Ecco la parte sulle espressioni non valide:

```text
calculator, invalid expressions:
  2 ** 10  →  Error: Value expected (char 4). Fix the expression and try again.
  15 *   →  Error: Unexpected end of expression (char 6). Fix the expression and try again.
  population * 2  →  Error: Undefined symbol population. Fix the expression and try again.
  process.exit()  →  Error: Undefined symbol process. Fix the expression and try again.
```

Prova sempre i tool da soli prima di darli a un agente: è molto più facile trovare un errore qui che in mezzo a una conversazione.

### Passo 2: lo stato

Tutta la memoria dell'agente è la conversazione. Per lo stato usiamo `MessagesAnnotation`, che ha un solo campo, `messages`, con un _reducer_ che aggiunge ogni nuovo messaggio alla lista invece di sostituirla.

```ts
type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;
```

La lista contiene tre tipi di messaggi:

- `HumanMessage`: la domanda dell'utente
- `AIMessage`: il testo del modello e le sue chiamate ai tool
- `ToolMessage`: i risultati dei tool, cioè le osservazioni

### Passo 3: il nodo di ragionamento

È il cuore del pattern. Il nodo `reasoning` passa al modello tutta la conversazione, preceduta da un messaggio di sistema (system message) che descrive il ciclo:

```ts
const llmWithTools = llm.bindTools(tools);

async function reasoning(state: State): Promise<Update> {
  const response = await llmWithTools.invoke([new SystemMessage(SYSTEM_PROMPT), ...state.messages]);
  return { messages: [response] };
}
```

`bindTools` invia al modello nome, descrizione e schema dei tool a ogni chiamata. La risposta è un `AIMessage` di due tipi possibili:

- con delle chiamate ai tool, nel campo `tool_calls`: l'agente vuole agire
- con solo testo: è la risposta finale

Il messaggio di sistema viene aggiunto a ogni chiamata e non finisce mai nello stato: nello stato restano solo la domanda, le risposte del modello e i risultati dei tool.

Il prompt chiede al modello di procedere un passo alla volta, di scrivere una breve frase per l'utente prima di ogni chiamata a un tool, di usare sempre la calcolatrice per i calcoli e di correggere l'input se un tool restituisce un errore:

```text
For each user question:
1. Decide what information you still need.
2. If a tool can provide it, call the tool. Before each tool call, write one short sentence for the user saying what you are about to check.
3. Read the tool result and decide whether you need another step.
4. When you have everything you need, give the final answer.
```

### Passo 4: il nodo dei tool

Per eseguire i tool usiamo `ToolNode`, da `@langchain/langgraph/prebuilt`:

```ts
const toolNode = new ToolNode(tools);
```

`ToolNode` legge le chiamate ai tool nell'ultimo `AIMessage`, le esegue tutte (in parallelo, se sono più di una) e restituisce un `ToolMessage` per ogni chiamata. Se un tool lancia un'eccezione, `ToolNode` la trasforma in un `ToolMessage` con il testo dell'errore, così anche in quel caso il modello la vede. Il nostro `calculator` però gestisce gli errori da solo, e restituisce un messaggio più utile per il modello.

### Passo 5: la funzione di routing

Dopo `reasoning`, un arco condizionale decide se continuare il ciclo o fermarsi:

```ts
function shouldContinue(state: State): "tools" | typeof END {
  const lastMessage = state.messages.at(-1);
  if (lastMessage !== undefined && AIMessage.isInstance(lastMessage) && (lastMessage.tool_calls?.length ?? 0) > 0) {
    return "tools";
  }
  return END;
}
```

`AIMessage.isInstance` controlla che l'ultimo messaggio sia un `AIMessage`, e dice a TypeScript che da lì in poi può leggerne il campo `tool_calls`.

LangGraph.js offre già una funzione equivalente, `toolsCondition`, sempre in `@langchain/langgraph/prebuilt`: restituisce `"tools"` se l'ultimo messaggio contiene chiamate ai tool, `END` altrimenti. Qui la scriviamo a mano per vedere cosa fa.

### Passo 6: il grafo

```ts
export const reactAgent = new StateGraph(MessagesAnnotation)
  .addNode("reasoning", reasoning)
  .addNode("tools", toolNode)
  .addEdge(START, "reasoning")
  .addConditionalEdges("reasoning", shouldContinue, ["tools", END])
  .addEdge("tools", "reasoning")
  .compile();
```

L'arco da `tools` a `reasoning` chiude il ciclo: dopo ogni azione, il modello osserva il risultato e decide di nuovo. Rispetto ai grafi dei capitoli [2](../02-grafi-di-workflow-semplici/) e [3](../03-archi-condizionali/) è questa la novità: un arco che torna indietro e crea un ciclo.

## Provare l'agente

[02-run-react-agent.ts](./esempi/02-run-react-agent.ts) esegue l'agente su tre domande di difficoltà crescente:

1. _"What's the weather like in Paris?"_: basta un tool, `get_weather`
2. _"What's the population of Paris, and if each person had 2 pets, how many pets would there be in total?"_: prima una ricerca, poi un calcolo sul risultato
3. _"How tall is the Eiffel Tower, and how long would it take light to travel that distance?"_: due ricerche e un calcolo che le combina

Per ogni domanda l'esempio stampa i tool usati, in ordine, e la risposta finale.

```ts
const result = await reactAgent.invoke({ messages: [new HumanMessage(question)] });
```

Il modello decide da solo quanti passi fare e in che ordine, quindi l'output può cambiare da un'esecuzione all'altra.

### Il ciclo passo per passo

Ecco come potrebbe andare la seconda domanda.

**Iterazione 1**

- **Decisione**: _"Prima mi serve la popolazione di Parigi"_
- **Azione**: `web_search({"query":"Paris population"})`
- **Osservazione**: _"Paris has a population of approximately 2.2 million people…"_

**Iterazione 2**

- **Decisione**: _"Ho la popolazione, ora devo calcolare 2,2 milioni × 2"_
- **Azione**: `calculator({"expression":"2.2 * 1000000 * 2"})`
- **Osservazione**: _"Result: 4400000"_

**Iterazione 3**

- **Decisione**: _"Ho tutte le informazioni"_
- **Risposta finale**: _"Paris has about 2.2 million people. If each had 2 pets, there would be 4.4 million pets."_

L'esempio mostra:

1. **un ragionamento sequenziale**: un passo alla volta
2. **la scelta dei tool**: tool diversi per bisogni diversi
3. **l'integrazione delle informazioni**: il risultato di un passo serve al passo successivo
4. **un processo trasparente**: ogni decisione si vede

## Leggere la traccia di esecuzione

Lo stato finale contiene tutta la conversazione, quindi dopo `invoke()` puoi ricostruire ogni passo. [03-execution-trace.ts](./esempi/03-execution-trace.ts) chiede all'agente _"Calculate 15 * 23, then add 100 to the result"_ e stampa ogni messaggio con `printMessage`, definita in [trace.ts](./esempi/trace.ts):

```ts
for (const [index, message] of result.messages.entries()) {
  console.log(`[${index + 1}] ${message.type}`);
  printMessage(message);
}
```

`printMessage` riconosce il tipo di messaggio e lo stampa come passo della traccia: `Status` e `Action` per un `AIMessage` con chiamate ai tool, `Observation` per un `ToolMessage`, `Final answer` per l'ultimo `AIMessage`.

Per leggere il testo di un messaggio usa `message.text`, non `message.content`. Con Claude, un `AIMessage` che chiama un tool non ha come contenuto una stringa ma una lista di blocchi, uno di testo e uno per ogni chiamata; `text` restituisce solo il testo.

Se il modello sbaglia un'espressione, nella traccia vedi anche la correzione: un'osservazione che inizia con `Error:`, seguita da una nuova azione con l'espressione corretta.

## Seguire il ciclo in streaming

`invoke()` restituisce lo stato solo alla fine. Per vedere i passi mentre succedono, usa `stream()`. [04-stream-react-loop.ts](./esempi/04-stream-react-loop.ts) chiede quante Torri Eiffel si potrebbero costruire con il PIL della Francia, e stampa ogni passo appena è pronto:

```ts
const stream = await reactAgent.stream(
  { messages: [new HumanMessage(question)] },
  { streamMode: "updates", recursionLimit: 10 },
);

for await (const chunk of stream) {
  for (const [nodeName, update] of Object.entries(chunk)) {
    console.log(`--- ${nodeName} ---`);
    for (const message of update.messages ?? []) {
      printMessage(message);
    }
  }
}
```

Con `streamMode: "updates"`, ogni elemento dello stream è l'aggiornamento di un nodo appena terminato, indicizzato con il nome del nodo: `{ reasoning: { messages: [...] } }` oppure `{ tools: { messages: [...] } }`. L'output alterna quindi blocchi `--- reasoning ---` e `--- tools ---`, finché l'ultimo `reasoning` non contiene la risposta finale.

### Limitare i passi

Un agente potrebbe continuare a chiamare tool senza mai arrivare a una risposta. `recursionLimit` fissa il numero massimo di passi del grafo; se non lo imposti vale 25. In questo grafo ogni passo esegue un solo nodo. Con 10, l'agente può fare al massimo 4 giri `reasoning → tools` più la risposta finale.

Quando il limite viene superato, il grafo lancia un `GraphRecursionError`, che l'esempio intercetta:

```ts
} catch (error) {
  if (error instanceof GraphRecursionError) {
    console.log(`Stopped: the agent did not finish within the step limit.\n${error.message}`);
  } else {
    throw error;
  }
}
```

## Vantaggi e limiti

I vantaggi:

- **un'esecuzione osservabile**: chiamate ai tool, risultati e messaggi di stato sono tutti nella traccia
- **un debug più facile**: vedi subito in quale passo qualcosa è andato storto
- **un agente che si adatta**: cambia strada in base ai risultati dei tool
- **risposte spiegabili**: puoi mostrare all'utente una breve motivazione e le fonti

I limiti:

- **più token**: ogni giro del ciclo rimanda al modello tutta la conversazione
- **più lentezza**: ogni passo è una chiamata al modello
- **passi superflui**: a volte il modello fa una chiamata in più del necessario
- **prompt da curare**: servono descrizioni dei tool chiare e un criterio preciso per fermarsi

Qualche buona pratica:

1. **un prompt di sistema chiaro**: spiega quando usare i tool e quando fermarsi
2. **tracce strutturate**: registra nodo, tool, argomenti, risultato e durata di ogni passo
3. **osservazioni controllate**: valida i risultati dei tool prima di usarli
4. **un limite ai passi**: imposta sempre `recursionLimit`
5. **errori come osservazioni**: fai restituire ai tool un errore leggibile, invece di interrompere il grafo
6. **visibilità per l'utente**: mostra brevi messaggi di stato o un riassunto, quando serve

## Quando usare ReAct

Va bene per:

- compiti di ricerca e di indagine
- problemi che richiedono più passi
- i casi in cui conta poter spiegare le decisioni
- decisioni complesse, che dipendono da informazioni da raccogliere
- debug e diagnosi di problemi

È meno adatto per:

- compiti semplici, da un solo passo
- i casi in cui la velocità è critica
- workflow molto strutturati, dove conviene Plan-and-Execute
- i casi in cui il ragionamento passo per passo è solo un costo in più

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Ciclo ReAct | Decidere, agire, osservare, ripetere | `reasoning → tools → reasoning → … → END` |
| Stato | La conversazione: domanda, risposte del modello, risultati dei tool | `MessagesAnnotation` |
| Nodo di ragionamento | Chiama il modello con i tool; risponde o chiede di agire | `llm.bindTools(tools)` |
| Nodo dei tool | Esegue le chiamate ai tool e restituisce le osservazioni | `new ToolNode(tools)` |
| Routing | Continua se ci sono chiamate ai tool, altrimenti termina | `shouldContinue`, oppure `toolsCondition` |
| Errori dei tool | Tornano al modello come testo, così può riprovare | `` return `Error: ...` `` |
| Calcoli sicuri | Un parser solo matematico al posto di `eval` | `evaluate()` di mathjs |
| Traccia | Si ricostruisce dai messaggi dello stato finale | `result.messages`, `message.text` |
| Streaming | L'aggiornamento di ogni nodo appena è pronto | `stream(input, { streamMode: "updates" })` |
| Limite ai passi | Ferma un agente che non finisce mai | `recursionLimit`, `GraphRecursionError` |

## Prossimi passi

ReAct decide un passo alla volta. Nei prossimi capitoli vedremo altri due modi di organizzare un agente:

- **capitolo 13**: Plan-and-Execute, che prepara prima un piano completo e poi lo esegue
- **capitolo 14**: Reflection (autocritica), in cui l'agente rilegge e migliora le proprie risposte

---

**Capitolo precedente**: [Capitolo 11 - Pattern agentici](../11-pattern-agentici/)
**Capitolo successivo**: [Capitolo 13 - Agente piano ed esecuzione](../13-agente-piano-ed-esecuzione/): impara a pianificare un compito prima di eseguirlo.
