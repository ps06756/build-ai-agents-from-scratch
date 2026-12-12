# Capitolo 8: Routing con Command

Nel [capitolo 3](../03-archi-condizionali/) hai imparato a scegliere il nodo successivo con gli **archi condizionali**: il nodo aggiorna lo stato, poi una funzione di routing separata legge lo stato e decide dove andare.

LangGraph offre un'alternativa: un nodo può restituire un oggetto **`Command`**, che contiene sia l'aggiornamento dello stato sia il nome del nodo da eseguire dopo. Così la decisione e il routing stanno nello stesso posto, dentro il nodo.

Non è un sostituto degli archi condizionali: sono due strumenti diversi, e puoi usarli anche nello stesso grafo.

## Cosa imparerai

Alla fine del capitolo saprai:

- cos'è un `Command` e come si usa per fare routing
- dichiarare le destinazioni possibili di un nodo con l'opzione `ends` di `addNode()`
- scrivere nodi che decidono da soli dove andare, anche in base alla risposta di un LLM
- terminare un workflow in anticipo con `goto: END`
- scegliere tra `Command` e archi condizionali, e combinarli nello stesso grafo

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/08-routing-con-command/esempi/01-content-moderation.ts
npx tsx --env-file=.env chapters/08-routing-con-command/esempi/02-support-router.ts
npx tsx chapters/08-routing-con-command/esempi/03-validation-early-exit.ts
npx tsx chapters/08-routing-con-command/esempi/04-mixed-routing.ts
```

Solo il secondo esempio chiama Claude, quindi solo lui ha bisogno di una API key: copia `.env.example` in `.env` e inserisci la tua. Gli altri non chiamano nessun modello.

| File | Contenuto |
|---|---|
| [01-content-moderation.ts](./esempi/01-content-moderation.ts) | Modera dei contenuti con `Command`: approvare, mandare in revisione, rifiutare |
| [02-support-router.ts](./esempi/02-support-router.ts) | Un LLM classifica i ticket di assistenza e il nodo li smista con `Command` |
| [03-validation-early-exit.ts](./esempi/03-validation-early-exit.ts) | Valida dei dati e, se non sono validi, termina subito con `goto: END` |
| [04-mixed-routing.ts](./esempi/04-mixed-routing.ts) | `Command` e archi condizionali nello stesso grafo |

## Dagli archi condizionali a Command

Con gli archi condizionali, la logica è divisa in tre pezzi: il nodo, la funzione di routing e la chiamata ad `addConditionalEdges()`.

```ts
// Il nodo aggiorna solo lo stato
function myNode(state: State): Update {
  return { field: "value" };
}

// Una funzione separata decide la strada
function route(state: State): "node_a" | "node_b" {
  return state.field === "value" ? "node_a" : "node_b";
}

builder.addConditionalEdges("my_node", route, ["node_a", "node_b"]);
```

Con `Command`, il nodo fa tutto da solo: decide, aggiorna lo stato e indica il nodo successivo.

```ts
function myNode(state: State): Command<unknown, Update, "node_a" | "node_b"> {
  if (condition) {
    return new Command({ goto: "node_a", update: { field: "value_a" } });
  }
  return new Command({ goto: "node_b", update: { field: "value_b" } });
}

builder.addNode("my_node", myNode, { ends: ["node_a", "node_b"] });
```

Non c'è nessuna funzione di routing e nessun arco in uscita da `my_node`. Al loro posto c'è l'opzione `ends`, che vediamo tra poco.

## L'oggetto Command

`Command` si importa da `@langchain/langgraph` e si crea con `new`. Per il routing servono due campi:

- **`goto`**: il nome del nodo da eseguire dopo, oppure `END` per terminare il grafo
- **`update`**: l'aggiornamento dello stato, lo stesso oggetto che il nodo restituirebbe normalmente

```ts
return new Command({
  goto: "reject_content",
  update: { decision: "rejected" },
});
```

Il grafo applica `update` allo stato come farebbe con un aggiornamento normale, poi passa al nodo indicato da `goto`. `update` è facoltativo: se il nodo deve solo scegliere la strada, basta `goto`.

### Il tipo di ritorno

`Command` ha tre parametri di tipo:

```ts
Command<unknown, Update, "node_a" | "node_b">
```

1. il tipo del valore `resume`, che serve a riprendere un grafo messo in pausa. Qui non lo usiamo, quindi `unknown`
2. il tipo dell'aggiornamento, cioè `Update`
3. i nomi dei nodi a cui `goto` può puntare, come unione di tipi letterali

Conviene scrivere sempre il tipo di ritorno. Con il tipo esplicito, TypeScript segnala un errore di battitura in `goto` o un campo sbagliato in `update`. Senza, accetta qualsiasi stringa. E a runtime un `goto` verso un nodo che non esiste non dà errori: il grafo applica l'aggiornamento e si ferma, senza dirti niente.

## Dichiarare le destinazioni con `ends`

Una funzione di routing degli archi condizionali ha una path map, che dice al grafo quali sono le destinazioni possibili. Un `Command`, invece, viene creato dentro il nodo mentre il grafo è già in esecuzione: prima di eseguire il nodo, il grafo non può sapere dove andrà.

Per questo, in LangGraph.js, un nodo che restituisce un `Command` deve dichiarare le sue destinazioni con l'opzione `ends` di `addNode()`:

```ts
.addNode("check_content", checkContent, {
  ends: ["approve_content", "review_content", "reject_content"],
})
```

`ends` serve a due cose.

**1. La validazione.** Quando chiami `compile()`, il grafo controlla che ogni nodo sia raggiungibile da qualche arco. Senza `ends`, nessun arco porta ai nodi di destinazione del `Command`, e `compile()` lancia un errore:

```
UnreachableNodeError: Node `approve_content` is not reachable.

If you are returning Command objects from your node,
make sure you are passing names of potential destination nodes as an "ends" array
into ".addNode(..., { ends: ["node1", "node2"] })".
```

Anche il contrario è un errore: se in `ends` scrivi il nome di un nodo che non esiste, `compile()` lo segnala con `Found edge ending at unknown node`.

**2. Il disegno del grafo.** `drawMermaid()` disegna le destinazioni di `ends` come frecce tratteggiate, le stesse degli archi condizionali. Senza `ends` il diagramma non mostrerebbe da dove parte il routing.

`ends` invece non limita l'esecuzione: a runtime il grafo va dove dice `goto`. Il controllo sui nomi lo fa TypeScript, grazie al tipo di ritorno del nodo.

> **Attenzione**: non aggiungere un arco normale in uscita da un nodo che restituisce un `Command`. Il grafo seguirebbe entrambi: sia l'arco normale sia il `goto`, ed eseguirebbe due nodi invece di uno.

## Esempio 1: moderare i contenuti con Command

Riprendiamo il sistema di moderazione del [capitolo 3](../03-archi-condizionali/), questa volta con `Command`:

```mermaid
graph LR
  START([START]) --> check_content
  check_content -.-> approve_content --> END([END])
  check_content -.-> review_content --> END
  check_content -.-> reject_content --> END
```

Il codice è in [01-content-moderation.ts](./esempi/01-content-moderation.ts).

Il nodo `check_content` controlla il testo e restituisce un `Command` diverso per ogni caso:

```ts
type ModerationRoute = "approve_content" | "review_content" | "reject_content";

function checkContent(state: State): Command<unknown, Update, ModerationRoute> {
  const content = state.content.toLowerCase();
  const bannedWords = ["spam", "scam", "fraud"];

  if (bannedWords.some((word) => content.includes(word))) {
    return new Command({ goto: "reject_content", update: { decision: "rejected" } });
  }

  if (content.includes("buy now") || content.includes("click here")) {
    return new Command({ goto: "review_content", update: { decision: "needs_review" } });
  }

  return new Command({ goto: "approve_content", update: { decision: "approved" } });
}
```

Confrontalo con la versione del capitolo 3: lì `check_content` impostava `moderationResult`, e una funzione `routeContent` lo rileggeva per scegliere il nodo. Qui il valore di `decision` e la destinazione si decidono nello stesso `if`.

Il grafo ha solo l'arco da `START` e quelli verso `END`. Da `check_content` non parte nessun arco: ci pensa `ends`.

```ts
const graph = new StateGraph(ContentState)
  .addNode("check_content", checkContent, {
    ends: ["approve_content", "review_content", "reject_content"],
  })
  .addNode("approve_content", approveContent)
  .addNode("review_content", reviewContent)
  .addNode("reject_content", rejectContent)
  .addEdge(START, "check_content")
  .addEdge("approve_content", END)
  .addEdge("review_content", END)
  .addEdge("reject_content", END)
  .compile();
```

L'esempio prova le tre strade e alla fine stampa il diagramma Mermaid del grafo. Nell'output vedrai le tre righe `check_content -.-> ...`: sono le destinazioni dichiarate in `ends`.

## Esempio 2: routing deciso da un LLM

Nel [capitolo 4](../04-llm-nei-grafi/) un LLM classificava i ticket di assistenza e una funzione di routing leggeva la classificazione. Con `Command`, lo stesso nodo chiama l'LLM e sceglie la strada:

```mermaid
graph LR
  START([START]) --> classify_ticket
  classify_ticket -.-> handle_technical --> END([END])
  classify_ticket -.-> handle_billing --> END
  classify_ticket -.-> handle_general --> END
```

Il codice è in [02-support-router.ts](./esempi/02-support-router.ts). Serve una API key.

Una mappa collega ogni categoria al nodo che la gestisce:

```ts
const CATEGORIES = ["technical", "billing", "general"] as const;
type Category = (typeof CATEGORIES)[number];

const HANDLERS = {
  technical: "handle_technical",
  billing: "handle_billing",
  general: "handle_general",
} as const satisfies Record<Category, string>;

type HandlerNode = (typeof HANDLERS)[Category];
```

`satisfies Record<Category, string>` controlla che la mappa abbia una voce per ogni categoria, senza perdere i tipi letterali dei nomi dei nodi. Da lì `HandlerNode` diventa `"handle_technical" | "handle_billing" | "handle_general"`.

Il nodo `classify_ticket` chiede all'LLM la categoria, accetta solo una delle tre previste e restituisce il `Command`:

```ts
async function classifyTicket(state: State): Promise<Command<unknown, Update, HandlerNode>> {
  const response = await llm.invoke([/* messaggio di sistema e ticket */]);

  // Mai fidarsi alla cieca della risposta dell'LLM
  const answer = response.text.trim().toLowerCase();
  let category = CATEGORIES.find((c) => c === answer);
  if (category === undefined) {
    category = "general";
  }

  return new Command({ goto: HANDLERS[category], update: { category } });
}
```

Il nodo è asincrono, quindi il tipo di ritorno è una `Promise` di `Command`. Il grafo attende la `Promise` e poi usa il `Command` come al solito.

`goto` non deve essere per forza una stringa scritta a mano: qui la destinazione si calcola con `HANDLERS[category]`. Il tipo di ritorno garantisce comunque che sia uno dei tre nodi.

I tre nodi `handle_*` chiamano l'LLM con un messaggio di sistema (system message) diverso e restituiscono un normale aggiornamento dello stato.

## Esempio 3: terminare in anticipo con `goto: END`

`END` è una destinazione valida anche per `goto`. Un nodo di validazione può così fermare il workflow appena trova un errore, senza eseguire gli altri nodi:

```mermaid
graph LR
  START([START]) --> validate_input
  validate_input -.-> process_data --> END([END])
  validate_input -.-> END
```

Il codice è in [03-validation-early-exit.ts](./esempi/03-validation-early-exit.ts).

I dati in ingresso sono di tipo `Partial<User>`: ogni campo può mancare. Il nodo `validate_input` controlla i campi e, se qualcosa non va, va direttamente a `END`:

```ts
function validateInput(state: State): Command<unknown, Update, "process_data" | typeof END> {
  const { name, email, age } = state.data;

  if (name === undefined || email === undefined || age === undefined) {
    // ...
    return new Command({ goto: END, update: { isValid: false, errorMessage } });
  }

  if (!Number.isInteger(age) || age < 0) {
    const errorMessage = "Age must be a non-negative integer";
    return new Command({ goto: END, update: { isValid: false, errorMessage } });
  }

  return new Command({ goto: "process_data", update: { isValid: true, user: { name, email, age } } });
}
```

Dopo il primo `if`, TypeScript sa che `name`, `email` e `age` sono tutti definiti. Per questo l'ultimo `Command` può salvare nello stato un `User` completo, e `process_data` può leggerlo senza controllare di nuovo ogni campo.

Anche `END` va elencato in `ends`, altrimenti il diagramma non mostra l'uscita anticipata:

```ts
.addNode("validate_input", validateInput, { ends: ["process_data", END] })
```

L'esempio prova tre casi: dati validi, che passano da `process_data`; campi mancanti; un'età negativa. Negli ultimi due il grafo si ferma dopo `validate_input`, e `processedData` resta vuoto.

Con gli archi condizionali avresti ottenuto lo stesso risultato con una funzione di routing che restituisce `END`, come nel terzo esempio del [capitolo 3](../03-archi-condizionali/). Con `Command` la condizione che trova l'errore e l'uscita stanno nello stesso punto.

## Esempio 4: Command e archi condizionali insieme

I due approcci non si escludono. In [04-mixed-routing.ts](./esempi/04-mixed-routing.ts) un grafo che gestisce dei contenuti inviati dagli utenti li usa entrambi:

```mermaid
graph LR
  START([START]) --> detect_type
  detect_type -.-> process_text
  detect_type -.-> process_image
  process_text -.-> publish --> END([END])
  process_text -.-> request_changes --> END
  process_image -.-> publish
  process_image -.-> request_changes
```

- **`detect_type`** usa `Command`: capire se il contenuto è un testo o un'immagine è il lavoro del nodo, e la strada dipende direttamente da quello.
- **`process_text`** e **`process_image`** calcolano un punteggio di qualità. Dopo entrambi serve la stessa decisione (pubblicare o chiedere modifiche), quindi la scriviamo una volta sola in una funzione di routing e la usiamo con due archi condizionali.

```ts
function routeByQuality(state: State): "publish" | "request_changes" {
  return state.qualityScore >= 6 ? "publish" : "request_changes";
}

const graph = new StateGraph(SubmissionState)
  .addNode("detect_type", detectType, { ends: ["process_text", "process_image"] })
  // ...
  .addConditionalEdges("process_text", routeByQuality, ["publish", "request_changes"])
  .addConditionalEdges("process_image", routeByQuality, ["publish", "request_changes"])
  // ...
```

Con `Command` avresti dovuto ripetere la stessa logica dentro `process_text` e dentro `process_image`. La funzione di routing, invece, si riusa: i nodi di elaborazione calcolano solo il punteggio, e la decisione resta in un posto solo.

## Command o archi condizionali?

| Aspetto | Command | Archi condizionali |
|---|---|---|
| Dove sta il routing | Dentro il nodo | In una funzione di routing separata |
| Destinazioni possibili | Opzione `ends` di `addNode()` | Path map di `addConditionalEdges()` |
| Aggiornamento e routing | Nello stesso valore restituito | Il nodo aggiorna, la funzione legge lo stato e decide |
| Terminare in anticipo | `goto: END` | La funzione restituisce `END` |
| Riuso | La logica vale per quel nodo | La stessa funzione si può usare dopo più nodi |

Usa `Command` quando:

- la decisione nasce dalla logica del nodo, e il nodo sa già dove andare
- vuoi aggiornare lo stato e scegliere la strada nello stesso punto
- un nodo di validazione deve poter fermare il workflow appena trova un errore

Usa gli archi condizionali quando:

- più nodi condividono la stessa logica di routing
- vuoi tenere separati i nodi che elaborano i dati dalla logica che decide il percorso
- la decisione dipende da diversi campi dello stato, scritti da nodi diversi

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| `Command` | Un valore restituito dal nodo con aggiornamento e destinazione | `new Command({ goto, update })` |
| `goto` | Il nodo da eseguire dopo, oppure `END` | `goto: "process_data"` |
| `update` | L'aggiornamento dello stato, come in un nodo normale | `update: { decision: "approved" }` |
| Tipo di ritorno | Fa controllare a TypeScript i nomi in `goto` e i campi di `update` | `Command<unknown, Update, "a" \| "b">` |
| `ends` | Dichiara le destinazioni possibili, per la validazione e il disegno | `addNode("n", fn, { ends: ["a", "b"] })` |
| Uscita anticipata | Il nodo termina il grafo | `new Command({ goto: END, update })` |
| Approccio misto | `Command` e archi condizionali nello stesso grafo | `ends` + `addConditionalEdges()` |

## Prossimi passi

Ora conosci due modi di fare routing in LangGraph:

- **archi condizionali** ([capitolo 3](../03-archi-condizionali/)): una funzione di routing separata legge lo stato e decide
- **Command** (questo capitolo): il nodo decide da solo dove andare

Scegli quello più adatto al caso, oppure usali insieme.

Nel prossimo capitolo lasceremo per un momento la struttura dei grafi e ci concentreremo sui prompt: vedremo il prompting zero-shot e few-shot, i messaggi di sistema e i template di prompt, per ottenere risposte migliori dall'LLM.

---

**Capitolo precedente**: [Capitolo 7 - Pattern avanzati di ToolNode](../07-pattern-avanzati-di-toolnode/)
**Capitolo successivo**: [Capitolo 9 - Tecniche di prompting](../09-tecniche-di-prompting/)
