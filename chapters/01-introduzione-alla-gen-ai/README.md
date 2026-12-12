# Capitolo 1: Introduzione alla GenAI

Prima di scrivere codice, è importante capire le basi della GenAI, l'intelligenza artificiale generativa: cosa sono gli LLM, gli agenti, il RAG, le sessioni, la memoria, i tool e lo human in the loop.

Alla fine del capitolo mettiamo insieme i primi pezzi in un "Hello World" con LangGraph: un chatbot che chiama Claude.

## Cosa imparerai

Alla fine del capitolo saprai:

- cos'è un LLM e cosa può restituire
- cos'è un agente AI e in cosa si distingue da una singola chiamata a un LLM
- come il RAG permette a un LLM di rispondere usando i tuoi dati
- la differenza tra sessione, memoria a breve termine e memoria a lungo termine
- come un LLM usa i tool per agire sul mondo esterno
- quando conviene fermare un agente e chiedere conferma a una persona (human in the loop)
- costruire un primo grafo LangGraph.js che chiama Claude, in una conversazione a un turno e a più turni

## Eseguire gli esempi

Gli esempi sono in TypeScript e si eseguono con Node.js 22 o successivo. Dalla cartella principale del repository:

1. installa le dipendenze:

   ```bash
   npm install
   ```

2. copia `.env.example` in `.env` e inserisci la tua API key di Anthropic, che trovi nella [console di Anthropic](https://console.anthropic.com/):

   ```bash
   cp .env.example .env
   ```

   Nello stesso file, `ANTHROPIC_MODEL` sceglie il modello Claude da usare. Non condividere mai il file `.env`.

3. esegui gli esempi. L'opzione `--env-file=.env` carica le variabili del file `.env`:

   ```bash
   npx tsx --env-file=.env chapters/01-introduzione-alla-gen-ai/esempi/01-single-turn-conversation.ts
   npx tsx --env-file=.env chapters/01-introduzione-alla-gen-ai/esempi/02-stream-response.ts
   npx tsx --env-file=.env chapters/01-introduzione-alla-gen-ai/esempi/03-multi-turn-conversation.ts
   ```

Tutti gli esempi di questo capitolo chiamano Claude, quindi serve la API key. Se manca, l'esempio si ferma subito con l'errore `Anthropic API key not found`.

| File | Contenuto |
|---|---|
| [chatbot-graph.ts](./esempi/chatbot-graph.ts) | Il modello, il nodo `chatbot` e il grafo. Gli altri file lo importano |
| [01-single-turn-conversation.ts](./esempi/01-single-turn-conversation.ts) | Stampa il grafo, poi invia un messaggio e stampa la risposta |
| [02-stream-response.ts](./esempi/02-stream-response.ts) | Legge la risposta mentre il grafo è in esecuzione, prima nodo per nodo e poi token per token |
| [03-multi-turn-conversation.ts](./esempi/03-multi-turn-conversation.ts) | Una conversazione in tre turni, in cui l'AI ricorda i messaggi precedenti |

## LLM

I Large Language Model (LLM) sono modelli, sviluppati da diverse aziende, che ricevono in input una sequenza di messaggi e restituiscono un nuovo messaggio.

Il messaggio restituito da un LLM può essere:

1. un semplice messaggio di testo
2. un messaggio di testo con una o più chiamate a dei tool, se servono

Per esempio, supponiamo di inviare a Claude questa sequenza di messaggi:

```ts
[new HumanMessage("What is the capital of USA?")]
```

Claude potrebbe rispondere con:

```ts
new AIMessage("The capital of USA is Washington DC")
```

La domanda è abbastanza semplice: l'LLM può rispondere con quello che ha imparato durante l'addestramento.

Ora supponiamo di fare una domanda per cui l'LLM deve "parlare" con il mondo esterno:

```ts
[new HumanMessage("What is the current temperature in Washington DC?")]
```

L'LLM non ha accesso ai dati meteo aggiornati, quindi potrebbe rispondere con:

```ts
new AIMessage({
  content: "To get the current temperature in Washington DC, I need to search the web",
  tool_calls: [{ id: "call_1", name: "google_search", args: { query: "Weather in Washington DC" } }],
})
```

Qui l'LLM dice che, per rispondere, ha bisogno di chiamare un tool esterno, `google_search`. L'LLM non esegue il tool: chiede di eseguirlo. Eseguirlo e restituirgli il risultato è compito del tuo codice.

## Agenti AI

Gli agenti AI sono workflow potenti, dei diagrammi di flusso potenziati, che chiamano un LLM più volte, elaborano le sue risposte e, se serve, lo richiamano ancora e ancora fino a completare un compito.

Per esempio, supponiamo di costruire un agente di assistenza clienti che risponde alle domande degli utenti. L'agente seguirebbe questi passi:

```mermaid
flowchart TD
    A[Inizio] --> B[Riceve la domanda dell'utente]
    B --> C[Carica i documenti di contesto pertinenti]
    C --> D[Genera la risposta]
    D --> E[Invia la risposta all'utente]
    E --> F{L'utente risponde?}
    F -->|Sì| B
    F -->|No| G[Fine della sessione]
```

È un workflow piuttosto semplice. Possiamo scriverlo da zero oppure usare un framework come **LangGraph**, che in questo corso usiamo nella sua versione per TypeScript, LangGraph.js.

Gli agenti che svilupperai potranno essere molto più complessi. Nei prossimi capitoli vedremo come costruire sia agenti semplici sia agenti complessi.

## Retrieval Augmented Generation (RAG)

La Retrieval Augmented Generation (RAG) è una tecnica in cui prima si recuperano le informazioni pertinenti da una base di conoscenza o da una raccolta di documenti, e poi si passano all'LLM perché generi una risposta precisa. Così l'LLM può rispondere a domande sui tuoi dati, anche se non li ha visti durante l'addestramento.

Per esempio, supponiamo che un'azienda abbia centinaia di documenti interni con le sue policy, e che un dipendente chieda:

```ts
[new HumanMessage("What is our company's policy on remote work?")]
```

Senza RAG, l'LLM non conosce le policy della tua azienda. Con il RAG, invece:

1. **Retrieve (recupera)**: cerchi tra i documenti aziendali quelli più pertinenti sul lavoro da remoto
2. **Augment (arricchisci)**: aggiungi i documenti trovati al prompt, come contesto
3. **Generate (genera)**: l'LLM legge i documenti e genera una risposta basata sulle policy reali

```ts
[
  new HumanMessage(`
    Context Documents:
    - Remote Work Policy.pdf: "Employees may work remotely up to 3 days per week..."
    - HR Guidelines.pdf: "Remote work requests must be approved by direct manager..."

    Question: What is our company's policy on remote work?
  `),
]
```

Ora l'LLM può rispondere in base alle policy della tua azienda, e non solo con le informazioni generiche imparate durante l'addestramento.

## Sessione

Una sessione è una singola interazione continua tra un utente e un agente AI. Inizia quando l'utente apre una conversazione e finisce quando la chiude, oppure quando il sistema la chiude dopo un periodo di inattività. Ogni sessione ha il suo contesto e la sua cronologia della conversazione.

Pensa a una sessione come a una telefonata: tutto quello che dici durante la chiamata fa parte della stessa sessione. Se riattacchi e richiami più tardi, inizia una nuova sessione.

Per esempio, immagina di usare il chatbot di assistenza di un sito web.

**Sessione 1 (lunedì mattina):**

```ts
[
  new HumanMessage("I need help resetting my password"),
  new AIMessage("I can help with that. What's your email address?"),
  new HumanMessage("john@example.com"),
  new AIMessage("I've sent a password reset link to john@example.com"),
  new HumanMessage("Thanks!"),
  new AIMessage("You're welcome! Is there anything else I can help with?"),
  new HumanMessage("No, that's all"),
]
// L'utente chiude la chat: la sessione 1 finisce
```

**Sessione 2 (lunedì pomeriggio, l'utente torna con un altro problema):**

```ts
[
  new HumanMessage("How do I update my billing information?"),
  new AIMessage("I can help you update your billing information..."),
]
// È una NUOVA sessione: l'AI non ricorda in automatico
// la conversazione sul reset della password della sessione 1
```

Nella sessione 2 l'AI riparte da zero. Non ricorda che prima avevi chiesto di reimpostare la password, perché è successo in un'altra sessione. Ogni sessione è indipendente, a meno che il sistema non implementi esplicitamente una memoria tra sessioni diverse (la vediamo nella prossima sezione).

Di solito una sessione:

- ha un ID univoco che la identifica
- conserva la cronologia della conversazione finché è attiva
- scade dopo un periodo di inattività, per esempio 30 minuti
- può essere chiusa dall'utente, per esempio chiudendo la chat o uscendo dall'account

## Memoria

In un agente AI, la memoria è la capacità di ricordare e usare le informazioni delle interazioni passate. Ne esistono due tipi principali: la memoria a breve termine e la memoria a lungo termine.

### Memoria a breve termine

La memoria a breve termine è la cronologia della conversazione all'interno di una singola sessione. L'LLM ricorda di cosa si è parlato prima nella conversazione corrente, e usa quel contesto per rispondere.

Per esempio, immagina di chattare con un assistente per gli acquisti:

```ts
[
  new HumanMessage("I'm looking for a gift for my mom"),
  new AIMessage("I'd be happy to help! What are your mom's interests?"),
  new HumanMessage("She loves gardening and reading mystery novels"),
  new AIMessage("Great! Based on that, I'd suggest..."),
  new HumanMessage("What about something under $50?"),
]
```

Nell'ultimo messaggio chiedi solo "qualcosa sotto i 50 dollari", senza dire che è per tua madre né quali sono i suoi interessi. L'AI può rispondere comunque, perché ha una memoria a breve termine della conversazione: ricorda che cerchi un regalo per tua madre, a cui piacciono il giardinaggio e i gialli.

Senza memoria a breve termine, l'AI risponderebbe "Sotto i 50 dollari per cosa?", perché non ricorderebbe il contesto.

### Memoria a lungo termine

La memoria a lungo termine conserva le informazioni tra una sessione e l'altra. Così l'AI può ricordare delle cose su di te anche dopo la fine della conversazione, quando torni giorni o settimane dopo.

Per esempio, immagina di usare un'app di allenamento.

**Giorno 1:**

```ts
[
  new HumanMessage("I want to start working out"),
  new AIMessage("Great! What are your fitness goals?"),
  new HumanMessage("I want to run a 5K in 3 months. I'm a complete beginner."),
  new AIMessage("Perfect! Let's start with a beginner running plan..."),
]
// Il sistema salva nella memoria a lungo termine:
// { goal: "5K in 3 months", experienceLevel: "beginner", startDate: "2024-01-15" }
```

**Giorno 15 (due settimane dopo):**

```ts
[
  new HumanMessage("Hey, I'm back!"),
  new AIMessage(
    "Welcome back! How has your 5K training been going? " +
      "You should be on week 2 of the beginner plan now.",
  ),
]
```

L'AI ricorda il tuo obiettivo, il tuo livello di esperienza e la data di inizio della prima conversazione. È la memoria a lungo termine in azione: il sistema ha salvato queste informazioni in un database e le ha recuperate quando sei tornato.

La memoria a lungo termine si realizza spesso con:

- profili utente salvati in un database
- riassunti delle conversazioni, salvati per ogni utente
- fatti e preferenze importanti, estratti dalle conversazioni e salvati
- le decisioni e le azioni importanti delle sessioni precedenti

## Tool

I tool sono funzioni che un LLM può chiamare per interagire con il mondo esterno. Gli LLM sono bravissimi a capire e generare testo, ma da soli non possono leggere informazioni in tempo reale, fare calcoli precisi, interrogare un database o chiamare un'API. I tool colmano questa lacuna: danno all'LLM la possibilità di agire.

Quando dai dei tool a un LLM, gli metti a disposizione un insieme di funzioni da chiamare quando servono. L'LLM sceglie il tool adatto in base alla richiesta dell'utente, lo chiama con i parametri giusti, riceve il risultato e lo usa per formulare la risposta.

Per esempio, immagina di costruire un agente che aiuta a organizzare i viaggi. Potresti dargli tre tool. In LangGraph.js un tool si crea con la funzione `tool` di `@langchain/core/tools`, a cui passi la funzione da eseguire, un nome, una descrizione e lo schema dei parametri, scritto con [Zod](https://zod.dev/):

```ts
const searchFlights = tool(
  async ({ origin, destination, date }) => {
    // qui chiameresti l'API di un servizio di voli
    return `Found 5 flights from ${origin} to ${destination} on ${date}`;
  },
  {
    name: "search_flights",
    description: "Search for available flights between two cities",
    schema: z.object({
      origin: z.string().describe("Departure city"),
      destination: z.string().describe("Arrival city"),
      date: z.string().describe("Travel date in YYYY-MM-DD format"),
    }),
  },
);

const getWeather = tool(async ({ city }) => `${city}: 45°F, cloudy with light rain`, {
  name: "get_weather",
  description: "Get current weather for a city",
  schema: z.object({ city: z.string().describe("City name") }),
});

const calculateBudget = tool(
  async ({ flightCost, hotelCost, days }) => `Total: $${flightCost + hotelCost * days}`,
  {
    name: "calculate_budget",
    description: "Calculate total trip cost",
    schema: z.object({ flightCost: z.number(), hotelCost: z.number(), days: z.number() }),
  },
);
```

L'LLM non vede il codice delle funzioni: vede solo il nome, la descrizione e lo schema di ogni tool. Per questo una buona descrizione è importante.

Ecco una conversazione con questi tool:

```ts
[
  new HumanMessage("I want to fly from New York to Paris on December 25th. What's the weather like there?"),

  new AIMessage({
    content: "Let me search for flights and check the weather for you.",
    tool_calls: [
      { id: "call_1", name: "search_flights", args: { origin: "New York", destination: "Paris", date: "2024-12-25" } },
      { id: "call_2", name: "get_weather", args: { city: "Paris" } },
    ],
  }),

  new ToolMessage({ tool_call_id: "call_1", name: "search_flights", content: "Found 5 flights ranging from $450 to $850" }),
  new ToolMessage({ tool_call_id: "call_2", name: "get_weather", content: "Paris: 45°F, Cloudy with light rain" }),

  new AIMessage(
    "I found 5 available flights from New York to Paris on December 25th, with prices ranging from $450 to $850. " +
      "The weather in Paris is currently 45°F and cloudy with light rain, so pack accordingly!",
  ),

  new HumanMessage("If I book the $450 flight and spend $100/night for 3 nights on hotel, what's my total?"),

  new AIMessage({
    content: "Let me calculate that for you.",
    tool_calls: [{ id: "call_3", name: "calculate_budget", args: { flightCost: 450, hotelCost: 100, days: 3 } }],
  }),

  new ToolMessage({ tool_call_id: "call_3", name: "calculate_budget", content: "Total: $750 (Flight: $450 + Hotel: $300)" }),

  new AIMessage("Your total trip cost would be $750, which includes the $450 flight and $300 for 3 nights at the hotel."),
]
```

Ogni `ToolMessage` contiene il risultato di un tool. Il campo `tool_call_id` lo collega alla chiamata che l'LLM aveva chiesto, così l'LLM sa a quale richiesta corrisponde ogni risultato.

Nota come l'LLM:

1. **capisce che servono informazioni esterne** (voli e meteo)
2. **sceglie i tool giusti** tra quelli disponibili
3. **chiama più tool in parallelo**, per essere efficiente
4. **usa i risultati** per dare una risposta completa
5. **chiama un altro tool** quando gli chiedi di calcolare il budget

Alcuni tipi di tool comuni:

- **ricerca**: ricerca sul web, query su un database, ricerca nei documenti
- **chiamate API**: API meteo, prenotazione di voli, pagamenti
- **calcolo**: operazioni matematiche, conversioni di valuta, calcoli sulle date
- **dati**: leggere e scrivere file, interrogare database, aggiornare fogli di calcolo
- **comunicazione**: inviare email, scrivere su Slack, creare notifiche

I tool trasformano un semplice chatbot in un agente AI capace di fare davvero delle cose nel mondo reale.

## Human in the loop

Lo human in the loop (HITL, "una persona nel ciclo") è un pattern in cui l'agente AI si ferma durante l'esecuzione per chiedere a una persona un'approvazione o un input, prima di eseguire un'azione critica. È importante per le attività che richiedono una supervisione umana, come le transazioni finanziarie, l'invio di email importanti o la cancellazione di dati.

Invece di completare ogni passo in autonomia, l'agente si ferma nei punti decisivi e aspetta che una persona esamini e approvi l'azione. Così hai più sicurezza, più precisione e il controllo sulle decisioni importanti.

Per esempio, immagina di costruire un agente che risponde in automatico alle email dell'assistenza clienti.

**Senza human in the loop (completamente automatico):**

```ts
[
  // l'email del cliente
  new HumanMessage("I want a refund for order #12345"),

  new AIMessage({
    content: "I'll process the refund right away.",
    tool_calls: [
      { id: "call_1", name: "process_refund", args: { orderId: "12345", amount: 299.99 } },
      { id: "call_2", name: "send_email", args: { to: "customer@example.com", subject: "Refund Processed" } },
    ],
  }),

  // Il rimborso viene eseguito in automatico, senza nessun controllo umano!
]
```

È rischioso: l'AI potrebbe concedere rimborsi che non andrebbero approvati, per esempio fuori dal periodo di reso, già rimborsati o richiesti in modo fraudolento.

**Con human in the loop:**

```ts
[
  // l'email del cliente
  new HumanMessage("I want a refund for order #12345"),

  new AIMessage({
    content: "Let me check the order details first.",
    tool_calls: [{ id: "call_1", name: "get_order_details", args: { orderId: "12345" } }],
  }),

  new ToolMessage({
    tool_call_id: "call_1",
    name: "get_order_details",
    content: "Order #12345: $299.99, purchased 45 days ago, return window is 30 days",
  }),

  // L'agente propone l'azione, ma non la esegue
  new AIMessage(
    "This order is outside the 30-day return window. " +
      "Proposed action: process a $299.99 refund for order #12345. Approve anyway?",
  ),

  // IL SISTEMA SI FERMA e aspetta l'approvazione di una persona

  // la risposta del supervisore
  new HumanMessage("The customer is a VIP. Approve the refund as an exception."),

  new AIMessage({
    content: "Understood. Processing the refund now.",
    tool_calls: [
      { id: "call_2", name: "process_refund", args: { orderId: "12345", amount: 299.99 } },
      { id: "call_3", name: "send_email", args: { to: "customer@example.com", subject: "Refund Approved" } },
    ],
  }),
]
```

In questo esempio l'agente:

1. **raccoglie le informazioni** sull'ordine
2. **individua un problema**: l'ordine è fuori dal periodo di reso
3. **si ferma e chiede un parere a una persona**, invece di approvare o rifiutare da solo
4. **aspetta l'approvazione** di un supervisore
5. **esegue l'azione** solo dopo averla ottenuta

In LangGraph.js, un nodo mette in pausa il grafo con la funzione `interrupt`, e il grafo riprende quando gli passi la risposta della persona.

Casi d'uso comuni dello human in the loop:

- **transazioni finanziarie**: approvare pagamenti, rimborsi o bonifici oltre una certa cifra
- **comunicazioni delicate**: rileggere le email prima di inviarle a clienti o interlocutori importanti
- **modifiche ai dati**: confermare prima di cancellare dei record o di fare modifiche in blocco
- **eccezioni alle regole**: gestire i casi limite che escono dalle regole normali
- **decisioni ad alto rischio**: qualsiasi azione con conseguenze importanti, che richiede giudizio

Lo human in the loop bilancia l'automazione, che porta efficienza, con la supervisione umana, che porta sicurezza e qualità. È utile soprattutto quando metti in produzione un agente per la prima volta, e vuoi conquistare fiducia prima di dargli più autonomia.

## Hello World con LangGraph

Ora mettiamo insieme i primi pezzi: un grafo LangGraph.js con un solo nodo, `chatbot`, che invia la conversazione a Claude e aggiunge la risposta allo stato.

```mermaid
graph LR
  START([START]) --> chatbot --> END([END])
```

Il grafo è definito in [chatbot-graph.ts](./esempi/chatbot-graph.ts); i tre esempi numerati lo importano e lo eseguono in modi diversi. Gli strumenti che usiamo qui (stato, nodi, archi) li vedremo in dettaglio nel [capitolo 2](../02-grafi-di-workflow-semplici/).

### Lo stato

Lo **stato** è la struttura dei dati che attraversa il workflow. Puoi pensarlo come la "memoria" che passa da un nodo all'altro: ogni nodo può leggerlo, elaborarlo e aggiornarlo.

Nel nostro esempio lo stato ha un solo campo, `messages`: l'elenco di tutti i messaggi della conversazione, sia dell'utente sia dell'AI. È un caso così comune che LangGraph.js offre uno stato già pronto, `MessagesAnnotation`:

```ts
type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;
```

`MessagesAnnotation` equivale a questa definizione:

```ts
const State = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
});
```

`messagesStateReducer` è un _reducer_: una funzione che stabilisce **come** aggiornare un campo dello stato quando un nodo restituisce un nuovo valore. Senza reducer, il nuovo valore sostituisce il vecchio. `messagesStateReducer`, invece, aggiunge i nuovi messaggi in fondo a quelli esistenti. È questo che conserva la cronologia della conversazione:

```ts
// Stato attuale
{ messages: [new HumanMessage("Hello")] }

// Il nodo restituisce
{ messages: [new AIMessage("Hi there!")] }

// Senza reducer: { messages: [AIMessage("Hi there!")] }, il messaggio dell'utente è perso
// Con messagesStateReducer: { messages: [HumanMessage("Hello"), AIMessage("Hi there!")] }
```

Il reducer accetta anche messaggi scritti come semplici oggetti, per esempio `{ role: "user", content: "Hello" }`, e li converte nella classe giusta, in questo caso `HumanMessage`.

### Il modello e il nodo

Il modello si crea una sola volta, e il nome del modello si legge dal file `.env`:

```ts
const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
```

Il costruttore legge la API key dalla variabile d'ambiente `ANTHROPIC_API_KEY`. Se non la trova, lancia l'errore `Anthropic API key not found`.

Un **nodo** è una funzione che svolge un compito nel workflow: riceve lo stato corrente, fa un lavoro (qui, chiamare l'LLM) e restituisce un aggiornamento dello stato.

```ts
async function chatbot(state: State): Promise<Update> {
  const response = await llm.invoke(state.messages);
  return { messages: [response] };
}
```

Il nodo:

1. legge i messaggi dallo stato, `state.messages`
2. li invia all'LLM, con `await llm.invoke(...)`: la chiamata è asincrona
3. restituisce solo la risposta, `{ messages: [response] }`

Grazie al reducer, la risposta viene **aggiunta** ai messaggi esistenti invece di sostituirli.

### Il grafo

```ts
export const graph = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  .addEdge(START, "chatbot")
  .addEdge("chatbot", END)
  .compile();
```

Un solo nodo e due archi: da `START` a `chatbot` e da `chatbot` a `END`.

## Esempio 1: una conversazione a un turno

[01-single-turn-conversation.ts](./esempi/01-single-turn-conversation.ts) stampa il grafo come diagramma Mermaid, poi invia un solo messaggio:

```ts
const result = await graph.invoke({
  messages: [{ role: "user", content: "Hello! Can you introduce yourself?" }],
});

const aiResponse = result.messages[1];
console.log(`\nAssistant: ${aiResponse?.text}`);
```

Lo stato finale contiene due messaggi: quello dell'utente e la risposta dell'AI. La proprietà `text` di un messaggio restituisce il suo contenuto come stringa.

La conversazione finisce qui: se esegui di nuovo l'esempio, il grafo riparte da zero, senza ricordare niente della volta precedente.

## Esempio 2: lo streaming

Con `invoke()` aspetti che il grafo abbia finito. Con `stream()` puoi leggere l'output mentre il grafo è in esecuzione: è utile per mostrare la risposta all'utente il prima possibile. [02-stream-response.ts](./esempi/02-stream-response.ts) prova due modalità.

**`streamMode: "updates"`**, la modalità predefinita, produce un evento per ogni nodo eseguito, con l'aggiornamento che il nodo ha restituito:

```ts
for await (const event of await graph.stream({
  messages: [{ role: "user", content: "Tell me a short joke!" }],
})) {
  for (const [node, update] of Object.entries(event)) {
    // ...
  }
}
```

Ogni evento ha la forma `{ chatbot: { messages: [AIMessage] } }`. Con un solo nodo, quindi, ricevi un solo evento, quando la risposta è già completa.

**`streamMode: "messages"`** produce invece la risposta dell'LLM pezzo per pezzo, man mano che il modello genera i token. Ogni evento è una coppia `[chunk, metadata]`, e `metadata.langgraph_node` indica il nodo che ha prodotto il pezzo:

```ts
for await (const [chunk, metadata] of await graph.stream(
  { messages: [{ role: "user", content: "Tell me another short joke!" }] },
  { streamMode: "messages" },
)) {
  if (metadata.langgraph_node === "chatbot") {
    process.stdout.write(chunk.text);
  }
}
```

È questa la modalità che fa comparire la risposta un po' alla volta, come nelle chat.

## Esempio 3: una conversazione a più turni

Il grafo non conserva niente tra un'esecuzione e l'altra. Per dare all'AI una memoria a breve termine, [03-multi-turn-conversation.ts](./esempi/03-multi-turn-conversation.ts) conserva la cronologia e la invia tutta a ogni turno:

```ts
let messages: BaseMessage[] = [];

for (const userMessage of turns) {
  const result = await graph.invoke({
    messages: [...messages, new HumanMessage(userMessage)],
  });
  messages = result.messages;
}
```

Lo stato finale di ogni turno contiene la cronologia, il nuovo messaggio dell'utente e la risposta dell'AI: diventa la cronologia del turno successivo.

L'esempio fa tre domande:

1. _"My name is Alice. What's the capital of France?"_
2. _"What's my name?"_
3. _"What capital did you tell me about earlier?"_

Al secondo turno l'AI ricorda il tuo nome, Alice; al terzo, la capitale di cui ha parlato, Parigi. È la memoria a breve termine in azione. Alla fine l'esempio stampa quanti messaggi sono stati scambiati: sei, tre dell'utente e tre dell'AI.

## Riepilogo

| Concetto | In breve |
|---|---|
| LLM | Riceve una sequenza di messaggi e restituisce un messaggio, con del testo ed eventualmente delle chiamate a tool |
| Agente AI | Un workflow che chiama un LLM più volte, fino a completare un compito |
| RAG | Recupera i documenti pertinenti e li passa all'LLM come contesto |
| Sessione | Una singola conversazione continua; ogni sessione è indipendente |
| Memoria a breve termine | La cronologia della conversazione nella sessione corrente |
| Memoria a lungo termine | Informazioni salvate e recuperate tra sessioni diverse |
| Tool | Funzioni che l'LLM può chiedere di eseguire per agire sul mondo esterno |
| Human in the loop | L'agente si ferma e chiede l'approvazione di una persona prima di un'azione critica |

E nel codice:

| Concetto | Nel codice |
|---|---|
| Stato con i messaggi | `MessagesAnnotation` |
| Reducer dei messaggi | `messagesStateReducer`, che aggiunge i messaggi invece di sostituirli |
| Modello | `new ChatAnthropic({ model })` |
| Chiamare il modello | `await llm.invoke(messages)` |
| Eseguire il grafo | `await graph.invoke({ messages })` |
| Streaming | `graph.stream(input, { streamMode: "updates" \| "messages" })` |
| Testo di un messaggio | `message.text` |

## Prossimi passi

Hai visto i concetti di base della GenAI e un primo grafo che chiama Claude. Nei prossimi capitoli vedremo:

- **Capitolo 2**: come funzionano i grafi, con stato, nodi e archi, ancora senza LLM
- **Capitolo 3**: come aggiungere logica condizionale ai workflow
- **Capitolo 4**: come chiamare un LLM dai nodi di un grafo

---

**Capitolo successivo**: [Capitolo 2 - Grafi di workflow semplici](../02-grafi-di-workflow-semplici/): impara il mattone fondamentale di LangGraph, il grafo.
