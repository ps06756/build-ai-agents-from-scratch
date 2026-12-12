# Capitolo 5: Tool calling di base

Un LLM è bravo a generare testo e a ragionare, ma da solo non può leggere dati in tempo reale, fare calcoli affidabili o agire su sistemi esterni. Per questo gli diamo dei **tool**: funzioni che il modello può chiedere di eseguire.

In questo capitolo impari a creare tool con LangChain.js, a provarli da soli e a darli a un modello. Poi esegui a mano le chiamate che il modello richiede. Nel capitolo 6 lo farà il grafo al posto tuo.

## Cosa imparerai

Alla fine del capitolo saprai:

- cos'è un tool e perché serve a un agente
- creare un tool con `tool()` e uno schema Zod
- riconoscere `DynamicStructuredTool` e scrivere un tool come classe che estende `StructuredTool`
- validare l'input di un tool con i vincoli di Zod
- provare un tool da solo con `invoke()`, senza modello
- dare i tool a un modello con `bindTools()` ed eseguire a mano le tool call che restituisce

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`. I primi quattro esempi chiamano i tool direttamente e non serve una API key:

```bash
npx tsx chapters/05-tool-calling-di-base/esempi/01-create-tools.ts
npx tsx chapters/05-tool-calling-di-base/esempi/02-dynamic-structured-tool.ts
npx tsx chapters/05-tool-calling-di-base/esempi/03-tool-class.ts
npx tsx chapters/05-tool-calling-di-base/esempi/04-input-validation.ts
```

Gli ultimi due chiamano Claude. Copia `.env.example` in `.env`, inserisci la tua API key e poi esegui:

```bash
npx tsx --env-file=.env chapters/05-tool-calling-di-base/esempi/05-bind-tools.ts
npx tsx --env-file=.env chapters/05-tool-calling-di-base/esempi/06-manual-tool-execution.ts
```

| File | Contenuto |
|---|---|
| [tools.ts](./esempi/tools.ts) | I tool condivisi: somma, moltiplicazione, meteo e costo di un viaggio. Gli altri file lo importano |
| [01-create-tools.ts](./esempi/01-create-tools.ts) | Stampa cosa vede il modello di un tool e chiama i tool direttamente |
| [02-dynamic-structured-tool.ts](./esempi/02-dynamic-structured-tool.ts) | Costruisce lo stesso tool con `new DynamicStructuredTool()` |
| [03-tool-class.ts](./esempi/03-tool-class.ts) | Un tool di ricerca scritto come classe, con un contatore interno |
| [04-input-validation.ts](./esempi/04-input-validation.ts) | Un tool di prenotazione con vincoli sull'input, e cosa succede se non li rispetti |
| [05-bind-tools.ts](./esempi/05-bind-tools.ts) | Dà i tool al modello e stampa le tool call che restituisce |
| [06-manual-tool-execution.ts](./esempi/06-manual-tool-execution.ts) | Il ciclo completo: domanda, tool call, esecuzione, risposta finale |

## Cos'è un tool

Un tool è una funzione con tre informazioni in più:

- un **nome**, con cui il modello la chiama
- una **descrizione**, che spiega al modello quando usarla
- uno **schema** dell'input, che dice quali argomenti passare e di che tipo

Il modello non esegue mai il tool. Legge nome, descrizione e schema, e se gli serve un tool risponde con una **tool call**: il nome del tool e gli argomenti da usare. Eseguire la funzione e restituire il risultato tocca al tuo codice.

Con i tool un agente può cercare sul web, interrogare un database, fare calcoli, chiamare delle API e molto altro.

## Cosa vede il modello

In Python, il decoratore `@tool` ricava lo schema dai type hint della funzione e la descrizione dalla sua docstring. In TypeScript non succede niente del genere: i tipi spariscono quando il codice viene compilato in JavaScript, e LangChain.js non legge i commenti. **Niente viene ricavato dai tipi o dai commenti.**

Al modello arrivano solo tre cose, che scrivi tu in modo esplicito:

- il `name`
- la `description`
- lo schema Zod, convertito in JSON Schema, comprese le descrizioni che aggiungi ai campi con `.describe()`

[01-create-tools.ts](./esempi/01-create-tools.ts) stampa proprio questo, per il tool `add_numbers`. `ChatAnthropic` usa la stessa funzione, `toJsonSchema()`, per convertire lo schema prima di inviarlo all'API:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "a": { "type": "number", "description": "First number" },
    "b": { "type": "number", "description": "Second number" }
  },
  "required": ["a", "b"],
  "additionalProperties": false
}
```

Per questo descrizioni chiare valgono quanto il codice: sono l'unica guida che il modello ha per scegliere il tool giusto e passargli gli argomenti giusti. Se ometti `description`, LangChain.js usa la descrizione dello schema oppure, in mancanza, un testo generico come `"add_numbers tool"`.

## Metodo 1: `tool()` con uno schema Zod

È il modo principale per creare un tool, e quello che userai quasi sempre. `tool()` riceve la funzione e un oggetto con nome, descrizione e schema:

```ts
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const addNumbers = tool(({ a, b }) => a + b, {
  name: "add_numbers",
  description: "Add two numbers together and return their sum.",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});
```

Lo schema fa due lavori:

- **per il modello**, diventa il JSON Schema che hai visto sopra
- **per TypeScript**, definisce il tipo dell'input: `a` e `b` sono `number` senza bisogno di annotarli, e un argomento sbagliato in `invoke()` è un errore di compilazione

Tutti i tool di questo capitolo usati con il modello sono in [tools.ts](./esempi/tools.ts): `add_numbers`, `multiply_numbers`, `get_weather` (che restituisce dati finti) e `trip_cost_calculator`.

### Provare un tool da solo

Prima di dare un tool a un modello, provalo da solo. Ogni tool ha un metodo `invoke()` che riceve l'input come oggetto:

```ts
await addNumbers.invoke({ a: 5, b: 3 });                // 8
await getWeather.invoke({ city: "San Francisco" });     // "The weather in San Francisco is sunny…"
```

`invoke()` prima valida l'input con lo schema, poi chiama la funzione. È sempre asincrono, anche quando la funzione non lo è.

## Metodo 2: avvolgere una funzione esistente

Spesso la funzione esiste già, magari in un modulo che non puoi modificare, e ha parametri posizionali:

```ts
export function calculateTripCost(
  flightCost: number,
  hotelCostPerNight: number,
  numNights: number,
): number {
  return flightCost + hotelCostPerNight * numNights;
}
```

In Python la avvolgeresti con `StructuredTool.from_function()`, che ricava lo schema dalla firma. In TypeScript usi ancora `tool()`: un tool riceve sempre un unico oggetto, quindi la funzione del tool lo spacchetta e passa i valori nell'ordine giusto. Lo schema lo scrivi tu, e puoi scegliere nome e descrizione più adatti al modello:

```ts
export const tripCostCalculator = tool(
  ({ flightCost, hotelCostPerNight, numNights }) =>
    calculateTripCost(flightCost, hotelCostPerNight, numNights),
  {
    name: "trip_cost_calculator",
    description: "Calculate the total cost of a trip, including flight and hotel expenses. ...",
    schema: z.object({
      flightCost: z.number().describe("Round-trip flight cost, in dollars"),
      hotelCostPerNight: z.number().describe("Hotel cost per night, in dollars"),
      numNights: z.number().int().describe("Number of nights at the hotel"),
    }),
  },
);
```

### La classe dietro `tool()`: `DynamicStructuredTool`

`tool()` è una scorciatoia: l'oggetto che restituisce è un `DynamicStructuredTool`. Puoi creare lo stesso tool anche con il costruttore della classe, come fa [02-dynamic-structured-tool.ts](./esempi/02-dynamic-structured-tool.ts):

```ts
const tripCostCalculatorFromClass = new DynamicStructuredTool({
  name: "trip_cost_calculator",
  description: "...",
  schema: z.object({ /* ... */ }),
  func: async ({ flightCost, hotelCostPerNight, numNights }) =>
    calculateTripCost(flightCost, hotelCostPerNight, numNights),
});
```

Rispetto a `tool()` è più verboso: la funzione va nel campo `func` e deve restituire una `Promise`, e la descrizione è obbligatoria. Non c'è un motivo per preferirlo in codice nuovo, ma lo incontrerai in documentazione ed esempi meno recenti. L'esempio controlla che le due versioni diano lo stesso risultato.

## Metodo 3: estendere `StructuredTool`

Quando un tool deve conservare uno stato tra una chiamata e l'altra, o ricevere delle dipendenze (un client HTTP, una connessione al database), puoi scriverlo come classe. È l'equivalente della sottoclasse di `BaseTool` in Python.

[03-tool-class.ts](./esempi/03-tool-class.ts) definisce un tool di ricerca che conta quante ricerche ha fatto:

```ts
const searchSchema = z.object({
  query: z.string().describe("The search query"),
  maxResults: z.number().int().min(1).default(5).describe("Maximum number of results to return"),
});

class WebSearchTool extends StructuredTool {
  name = "web_search";
  description = "Search the web for information. ...";
  schema = searchSchema;

  searchCount = 0;

  protected async _call({ query, maxResults }: z.infer<typeof searchSchema>): Promise<string> {
    this.searchCount += 1;
    // ...
  }
}
```

La classe dichiara `name`, `description` e `schema` come proprietà e implementa `_call()`. Non chiami mai `_call()` direttamente: chiami `invoke()`, che valida l'input e poi passa a `_call()` i valori già controllati, compresi quelli di default. `z.infer<typeof searchSchema>` ricava dallo schema il tipo dell'input.

In Python, la classe aveva anche un metodo `_arun()` per la versione asincrona. Qui non serve: `_call()` è già asincrono.

L'esempio esegue due ricerche: nell'output il contatore passa da `#1` a `#2`, e nella seconda `maxResults` prende il valore di default.

## Validare l'input con Zod

In Python, per i vincoli sull'input combinavi `@tool` con un modello Pydantic. In TypeScript lo schema Zod c'è già, quindi basta aggiungere i vincoli ai campi. [04-input-validation.ts](./esempi/04-input-validation.ts) definisce un tool di prenotazione:

```ts
const bookingSchema = z.object({
  city: z.string().describe("City where the hotel is located"),
  checkIn: z.iso.date().describe("Check-in date, in YYYY-MM-DD format"),
  checkOut: z.iso.date().describe("Check-out date, in YYYY-MM-DD format"),
  numGuests: z.number().int().min(1).max(10).describe("Number of guests, from 1 to 10"),
  roomType: z.enum(["standard", "deluxe", "suite"]).default("standard").describe("Type of room"),
});
```

- `z.iso.date()` accetta solo date valide nel formato `YYYY-MM-DD`
- `.int().min(1).max(10)` accetta solo numeri interi da 1 a 10
- `z.enum([...])` accetta solo i valori elencati
- `.default("standard")` usa `"standard"` quando il campo manca

Questi vincoli finiscono anche nel JSON Schema che riceve il modello (`minimum`, `maximum`, `enum`, `format`), così il modello sa quali valori sono ammessi.

Se l'input non rispetta lo schema, `invoke()` lancia un `ToolInputParsingException` e la funzione del tool non viene eseguita. L'esempio prova una data nel formato sbagliato e 20 ospiti:

```text
Received tool input did not match expected schema

✖ Invalid ISO date
  → at checkIn
✖ Too big: expected number to be <=10
  → at numGuests
```

**Attenzione ai valori di default**: nel JSON Schema che riceve il modello, un campo con `.default()` compare tra quelli obbligatori (`required`), con il valore di default indicato. Il modello quindi lo compilerà sempre. Puoi ometterlo solo quando chiami il tool a mano.

## Altre varianti

Esistono altre due varianti, che in questo tutorial non useremo:

- se chiami `tool()` senza `schema`, o con uno schema `z.string()`, ottieni un `DynamicTool`: un tool che riceve una sola stringa invece di un oggetto
- al posto di uno schema Zod puoi passare un oggetto JSON Schema scritto a mano; LangChain.js valida comunque l'input, ma la funzione lo riceve con tipo `unknown`, perché TypeScript non può ricavarne il tipo come fa con uno schema Zod

## Quale metodo scegliere

| Metodo | Quando usarlo | Pro | Contro |
|---|---|---|---|
| `tool()` con Zod | Quasi sempre | Poco codice, tipi ricavati dallo schema | Nessuno per i casi comuni |
| `tool()` che avvolge una funzione esistente | La funzione esiste già, con una firma diversa | Riusi il codice senza modificarlo | Lo schema va scritto a parte |
| `new DynamicStructuredTool()` | Solo per leggere codice esistente | È ciò che `tool()` crea | Più verboso di `tool()` |
| Classe che estende `StructuredTool` | Tool con stato o con dipendenze | Controllo completo, è una classe normale | Più codice |
| Vincoli Zod nello schema | Input con regole precise | Validazione prima di eseguire il tool | Niente: si aggiungono a qualsiasi metodo |

## Dare i tool al modello

Ora che i tool funzionano, li diamo a un modello. [05-bind-tools.ts](./esempi/05-bind-tools.ts) usa `bindTools()`:

```ts
const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
const llmWithTools = llm.bindTools(tools);

const response = await llmWithTools.invoke([new HumanMessage("What is 15 plus 27?")]);
```

`bindTools()` restituisce un nuovo oggetto modello che invia le definizioni dei tool a ogni richiesta; `llm` resta invariato.

Il modello risponde con un `AIMessage`. Se decide di usare un tool, il campo `tool_calls` contiene una o più tool call, ognuna con:

- `name`: il nome del tool da chiamare, per esempio `add_numbers`
- `args`: gli argomenti, per esempio `{ a: 15, b: 27 }`
- `id`: un identificativo della chiamata, che servirà per restituire il risultato

L'esempio stampa le tool call, ma non esegue nessun tool. Se il modello decide di non usare tool, il messaggio non contiene tool call e la risposta è direttamente nel suo testo.

## Eseguire le tool call a mano

[06-manual-tool-execution.ts](./esempi/06-manual-tool-execution.ts) completa il ciclo:

1. l'utente chiede quanto costa un viaggio (volo da 450 dollari, hotel da 120 dollari a notte per 5 notti)
2. il modello risponde con una tool call a `trip_cost_calculator`
3. il codice esegue il tool e mette il risultato in un `ToolMessage`
4. il codice invia di nuovo al modello tutta la conversazione
5. il modello scrive la risposta finale, usando il risultato del tool

La parte centrale è il ciclo sulle tool call:

```ts
const response = await llmWithTools.invoke(messages);
messages.push(response);

for (const toolCall of response.tool_calls ?? []) {
  const selectedTool = toolsByName.get(toolCall.name);
  if (!selectedTool) throw new Error(`Unknown tool: ${toolCall.name}`);

  const result = await selectedTool.invoke(toolCall.args);
  messages.push(new ToolMessage({ content: String(result), tool_call_id: toolCall.id ?? "" }));
}

const finalResponse = await llmWithTools.invoke(messages);
```

Tre dettagli importanti:

- **l'`AIMessage` resta nella conversazione**: ogni `ToolMessage` risponde a una delle sue tool call, quindi il modello deve vedere entrambi
- **`tool_call_id` collega il risultato alla chiamata**: se il modello chiede più tool insieme, è così che sa quale risultato appartiene a quale chiamata
- **`toolsByName` trova il tool dal nome**: è una `Map` di tipo `StructuredToolInterface`, il tipo comune a tutti i tool. Il tipo di `id` ammette `undefined`, per questo c'è `?? ""`

Se il modello risponde subito senza tool call, l'esempio stampa quella risposta e non chiama il modello una seconda volta.

C'è anche una scorciatoia: se passi a `invoke()` l'intera tool call invece dei soli argomenti, il tool restituisce direttamente un `ToolMessage` con `tool_call_id` già impostato:

```ts
const toolMessage = await selectedTool.invoke(toolCall);
```

L'esempio costruisce il `ToolMessage` a mano per mostrare cosa contiene.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Tool | Una funzione con nome, descrizione e schema dell'input | `tool(fn, { name, description, schema })` |
| Schema | Cosa vede il modello e da dove TypeScript ricava i tipi; niente viene ricavato dai commenti | `z.object({ a: z.number().describe("...") })` |
| `DynamicStructuredTool` | La classe che `tool()` crea | `new DynamicStructuredTool({ ..., func })` |
| Tool come classe | Per tool con stato o con dipendenze | `class X extends StructuredTool { _call() {} }` |
| Validazione | `invoke()` rifiuta l'input che non rispetta lo schema | `ToolInputParsingException` |
| Chiamata diretta | Prova un tool senza modello | `await myTool.invoke({ ... })` |
| `bindTools()` | Dà i tool al modello | `llm.bindTools(tools)` |
| Tool call | Il modello chiede di eseguire un tool | `response.tool_calls` |
| `ToolMessage` | Restituisce al modello il risultato di un tool | `new ToolMessage({ content, tool_call_id })` |

Regole pratiche:

1. **parti da `tool()`**, e passa a una classe solo se ti serve stato
2. **scrivi descrizioni chiare**, per il tool e per ogni campo: sono la guida del modello
3. **metti i vincoli nello schema**, così l'input sbagliato si ferma prima di arrivare alla funzione
4. **prova ogni tool da solo** con `invoke()`, prima di darlo a un modello

## Prossimi passi

In questo capitolo hai eseguito a mano ogni passo del tool calling: leggere le tool call, eseguire i tool, restituire i risultati al modello.

Nel capitolo 6 automatizzerai questo ciclo dentro un grafo LangGraph: un nodo già pronto, `ToolNode`, esegue i tool, e un arco condizionale decide se il modello ha finito o deve chiamare altri tool.

---

**Capitolo precedente**: [Capitolo 4 - Chiamare gli LLM nei grafi](../04-llm-nei-grafi/)
**Capitolo successivo**: [Capitolo 6 - Tool calling automatico](../06-tool-calling-automatico/): impara ad automatizzare l'esecuzione dei tool nei grafi.
