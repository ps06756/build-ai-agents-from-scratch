# Capitolo 13: Agente piano ed esecuzione

Nel [capitolo 12](../12-agente-react/) l'agente ReAct decide un passo alla volta: ragiona, agisce, osserva il risultato e ricomincia.

In questo capitolo costruiamo un agente che lavora in un altro modo. Usa il pattern **Plan-and-Execute** (pianifica ed esegui): prima scrive il piano completo del compito, poi lo esegue un passo alla volta.

L'agente che costruiremo è un piccolo analista di dati. Riceve un compito, per esempio _"calcola il fatturato annuale e la crescita da Q1 a Q4"_, e lo porta a termine con quattro tool.

## Cosa imparerai

Alla fine del capitolo saprai:

- spiegare il pattern Plan-and-Execute e quando conviene usarlo
- descrivere un piano con uno schema Zod e farlo scrivere a un LLM con l'output strutturato
- eseguire il piano un passo alla volta, con un nodo che si ripete grazie a un arco condizionale
- tenere traccia dei progressi nello stato del grafo
- combinare i risultati dei singoli passi in una risposta finale
- confrontare Plan-and-Execute con ReAct

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/13-agente-piano-ed-esecuzione/esempi/01-try-tools.ts
npx tsx --env-file=.env chapters/13-agente-piano-ed-esecuzione/esempi/02-run-agent.ts
```

Il primo esempio prova i tool a mano e non chiama nessun modello. Il secondo chiama Claude, quindi serve una API key: copia `.env.example` in `.env` e inserisci la tua API key.

| File | Contenuto |
|---|---|
| [tools.ts](./esempi/tools.ts) | I quattro tool dell'agente, con dati simulati. Gli altri file lo importano |
| [plan-execute-agent.ts](./esempi/plan-execute-agent.ts) | Lo schema del piano, lo stato, i nodi e il grafo dell'agente |
| [01-try-tools.ts](./esempi/01-try-tools.ts) | Chiama i tool a mano, per vedere cosa restituiscono |
| [02-run-agent.ts](./esempi/02-run-agent.ts) | Esegue l'agente su tre compiti, poi mostra il piano e i risultati dell'ultimo |

## Che cos'è Plan-and-Execute

Plan-and-Execute divide il lavoro dell'agente in due fasi distinte.

**Fase 1, la pianificazione.** L'agente:

- analizza il compito
- lo scompone in passi concreti
- per ogni passo indica quale tool usare, se ne serve uno
- produce un piano strutturato

**Fase 2, l'esecuzione.** L'agente:

- esegue i passi in ordine, usando i tool indicati
- conserva il risultato di ogni passo
- passa al passo successivo quando quello corrente è completato

Nel nostro agente c'è anche una terza fase, la **finalizzazione**: un ultimo nodo combina i risultati di tutti i passi in una risposta finale.

Ecco due piani che un agente di questo tipo potrebbe scrivere.

**Compito**: _"Crea un report trimestrale delle vendite"_

```text
Step 1: Retrieve sales data for Q1-Q4
Step 2: Calculate total revenue per quarter
Step 3: Calculate growth rates quarter-over-quarter
Step 4: Identify top 5 products by revenue
Step 5: Create summary statistics
Step 6: Generate executive summary
```

**Compito**: _"Studia i concorrenti e confronta i prezzi"_

```text
Step 1: Identify main competitors (search web)
Step 2: For each competitor, find pricing information
Step 3: Organize pricing data in structured format
Step 4: Calculate average competitor price
Step 5: Compare with our pricing
Step 6: Generate pricing comparison report
```

## Plan-and-Execute e ReAct

ReAct (Reasoning + Acting), che hai visto nel [capitolo 12](../12-agente-react/), ragiona di nuovo a ogni passo. Plan-and-Execute invece traccia tutta la strada all'inizio:

```text
ReAct:             ragiona → agisci → ragiona → agisci → ragiona → agisci
Plan-and-Execute:  pianifica tutti i passi → esegui il passo 1 → esegui il passo 2 → esegui il passo 3
```

| Aspetto | Plan-and-Execute | ReAct |
|---|---|---|
| Pianificazione | All'inizio, completa | Un passo alla volta |
| Flessibilità | Minore: il piano è fisso | Maggiore: si adatta a ogni passo |
| Prevedibilità | Alta | Media |
| Cosa vedi | Il piano intero, prima di eseguirlo | Il ragionamento di ogni passo |
| Efficienza | Non ripianifica tra un passo e l'altro | Può esplorare strade inutili |
| Adatto a | Workflow strutturati | Esplorazione con molte incognite |
| Se qualcosa cambia | Bisogna ripianificare | Si adatta in modo naturale |

### Quando usarlo

Plan-and-Execute funziona bene per:

- compiti ben definiti, con passi chiari
- workflow con una struttura nota, come l'elaborazione di dati in più passi, i report e le operazioni in blocco
- i casi in cui vuoi vedere il piano prima che venga eseguito

Non è la scelta migliore per:

- compiti molto incerti o ricerche esplorative
- compiti che richiedono di cambiare strada spesso, perché la situazione cambia rapidamente
- operazioni semplici, che si risolvono in un solo passo

## Il workflow

```mermaid
graph LR
  START([START]) --> planner
  planner -.-> executor
  planner -.-> finalizer
  executor -.-> executor
  executor -.-> finalizer
  finalizer --> END([END])
```

- **`planner`** scrive il piano.
- **`executor`** esegue **un solo passo** del piano. Dopo ogni passo, un arco condizionale lo fa ripartire finché restano passi da eseguire.
- **`finalizer`** combina i risultati di tutti i passi nella risposta finale.

Tutto il codice dell'agente è in [plan-execute-agent.ts](./esempi/plan-execute-agent.ts).

## Passo 1: lo schema del piano

Il piano deve avere una struttura precisa, perché l'executor lo legge passo per passo. Lo descriviamo con due schemi Zod: un passo (`Step`) e il piano completo (`ExecutionPlan`).

```ts
const Step = z
  .object({
    stepNumber: z.number().describe("Step number in sequence (1, 2, 3...)"),
    description: z.string().describe("What to do in this step"),
    toolNeeded: ToolName.nullable().describe("Tool to use for this step, or null if no tool is needed"),
  })
  .describe("A single step in the execution plan");

export const ExecutionPlan = z
  .object({
    task: z.string().describe("The original task to accomplish"),
    steps: z.array(Step).describe("Ordered list of steps to execute"),
  })
  .describe("A complete execution plan for a task");

export type ExecutionPlan = z.infer<typeof ExecutionPlan>;
```

Le descrizioni passate a `.describe()` finiscono nello schema JSON che riceve il modello: sono istruzioni per l'LLM, non solo commenti.

`toolNeeded` non è una stringa qualsiasi. `ToolName` è uno `z.enum` con i nomi dei quattro tool, e `.nullable()` aggiunge `null` per i passi che non usano tool. Così il planner può scegliere solo un tool che esiste: se scrivesse un nome inventato, la validazione dello schema fallirebbe.

`z.infer` ricava dallo schema il tipo TypeScript del piano. Lo schema e il tipo hanno lo stesso nome: TypeScript li distingue, perché uno è un valore e l'altro un tipo.

## Passo 2: i tool

L'agente ha quattro tool, definiti in [tools.ts](./esempi/tools.ts) con `tool()` di `@langchain/core/tools`:

| Tool | Cosa fa |
|---|---|
| `search_database` | Cerca in un database interno simulato: vendite per trimestre, clienti, dipendenti, magazzino |
| `calculate` | Valuta un'espressione matematica |
| `web_search` | Cerca sul web simulato: media del settore, tendenze di mercato, concorrenti |
| `create_summary` | Finge di riassumere dei dati: ne restituisce i primi 100 caratteri |

I dati sono finti, così gli esempi si comportano sempre allo stesso modo.

### Il tool calculate

L'originale Python di questo capitolo valutava le espressioni con `eval`. Valutare con `eval` un testo scritto da un LLM significa eseguire codice arbitrario. Qui usiamo `evaluate` della libreria [mathjs](https://mathjs.org/), che capisce solo espressioni matematiche:

```ts
export const calculate = tool(
  ({ expression }) => {
    try {
      return `Result: ${format(evaluate(expression), { precision: 14, upperExp: 15 })}`;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return `Calculation error: ${message}`;
    }
  },
  {
    name: "calculate",
    description:
      "Perform calculations. Use this for any mathematical operation. " +
      "Write plain numbers without thousands separators or currency symbols " +
      "(1200000, not $1,200,000) and use ^ for powers (2^10).",
    schema: z.object({ expression: z.string().describe("...") }),
  },
);
```

Tre dettagli:

- **gli errori tornano come testo**: se l'espressione non è valida, il tool non lancia un'eccezione ma restituisce un messaggio. Il risultato del passo lo riporta, e i passi successivi possono tenerne conto.
- **la descrizione spiega il formato**: il database restituisce cifre come `$1,200,000`, che mathjs non sa leggere. La descrizione chiede numeri senza separatori e ricorda che le potenze si scrivono con `^`.
- **`format` arrotonda il risultato** a 14 cifre significative, così `0.1 + 0.2` diventa `0.3`. `upperExp: 15` evita la notazione esponenziale per i numeri sotto 10<sup>15</sup>: `6050000` invece di `6.05e+6`.

[01-try-tools.ts](./esempi/01-try-tools.ts) chiama i quattro tool a mano. Ecco la parte dedicata a `calculate`:

```text
calculate
  1200000 + 1450000 + 1600000 + 1800000  → Result: 6050000
  (1800000 - 1200000) / 1200000 * 100    → Result: 50
  (1450000 - 1200000) / 1200000 * 100    → Result: 20.833333333333
  1.12 ^ 2                               → Result: 1.2544
  $1,200,000 + 1                         → Calculation error: Unexpected operator , (char 3)
```

### Trovare un tool dal nome

Il piano indica i tool per nome, quindi l'executor ha bisogno di una tabella che dal nome porti al tool:

```ts
export const toolsByName = {
  search_database: searchDatabase,
  calculate,
  web_search: webSearch,
  create_summary: createSummary,
} satisfies Record<ToolName, unknown>;
```

`satisfies` fa controllare a TypeScript che l'oggetto abbia una chiave per ogni nome di `ToolName`, e nessuna in più. Se aggiungi un nome all'enum e dimentichi il tool, il type-check fallisce.

## Passo 3: lo stato

```ts
export const PlanExecuteState = Annotation.Root({
  task: Annotation<string>,              // input
  plan: Annotation<ExecutionPlan>,       // scritto dal planner
  currentStep: Annotation<number>,       // indice del prossimo passo (da 0)
  stepResults: Annotation<string[]>,     // un risultato per ogni passo eseguito
  finalAnswer: Annotation<string>,       // output, scritto dal finalizer
});
```

`currentStep` e `stepResults` sono il **tracciamento dei progressi**: in ogni momento dicono quali passi sono fatti, qual è il prossimo e quanti ne restano.

## Passo 4: il planner

Il planner è la fase 1. Chiede al modello un piano nella forma di `ExecutionPlan`, con l'output strutturato:

```ts
const plannerLlm = llm.withStructuredOutput(ExecutionPlan, { method: "jsonSchema" });
```

`plannerLlm.invoke(...)` restituisce un oggetto di tipo `ExecutionPlan`, già validato con lo schema Zod.

Perché `method: "jsonSchema"`? Il metodo predefinito di `ChatAnthropic` ottiene l'output strutturato **forzando** il modello a chiamare un tool. I modelli con il ragionamento esteso sempre attivo, come `claude-sonnet-5-5`, non supportano una chiamata forzata: LangChain allora non la forza e stampa un avviso. Con `"jsonSchema"` usiamo invece l'output strutturato nativo dell'API di Anthropic, che funziona anche con questi modelli.

Il messaggio di sistema (system message) elenca i tool disponibili. L'elenco si costruisce dai tool stessi, così non va aggiornato a mano:

```ts
const toolList = Object.values(toolsByName)
  .map((t) => `- ${t.name}: ${t.description}`)
  .join("\n");
```

Il nodo restituisce il piano e azzera i progressi:

```ts
return { plan, currentStep: 0, stepResults: [] };
```

## Passo 5: l'executor

L'executor è la fase 2. A ogni chiamata esegue **un solo passo**, quello indicato da `currentStep`. Ci sono due casi.

**Il passo usa un tool.** L'executor chiede al modello gli argomenti del tool, poi lo chiama:

```ts
const selectedTool: StructuredToolInterface = toolsByName[step.toolNeeded];

const argsLlm = llm.withStructuredOutput(selectedTool.schema, { method: "jsonSchema" });
const args: Record<string, unknown> = await argsLlm.invoke([new HumanMessage(/* step, tool, previous results */)]);

const output: unknown = await selectedTool.invoke(args);
```

Lo schema dell'output strutturato è lo schema stesso del tool: il modello risponde con un oggetto che ha esattamente i campi che il tool si aspetta, per esempio `{ expression: "..." }` per `calculate`. Nel prompt ci sono la descrizione del passo, la descrizione del tool e i risultati dei passi precedenti, da cui il modello prende i numeri.

I quattro tool hanno tipi diversi, perché hanno schemi diversi. Il tipo comune `StructuredToolInterface` permette di chiamarne uno qualsiasi. In cambio TypeScript non conosce più la forma degli argomenti, ma non è un problema: il tool li valida a runtime con il suo schema Zod, e lancia un errore se non corrispondono.

**Il passo non usa un tool.** Il modello completa il passo ragionando sui risultati precedenti, e la sua risposta diventa il risultato del passo. `response.text` contiene solo il testo della risposta, senza gli eventuali blocchi di ragionamento.

In entrambi i casi il nodo aggiunge il risultato a quelli precedenti e passa al passo successivo:

```ts
return {
  stepResults: [...stepResults, result],
  currentStep: currentStep + 1,
};
```

## Passo 6: il finalizer

Il finalizer è la fase 3. Mette nel prompt il compito originale e il risultato di ogni passo, e chiede al modello una risposta finale completa. La salva in `finalAnswer`.

## Passo 7: il routing e il grafo

La funzione di routing pone sempre la stessa domanda: restano passi da eseguire?

```ts
function shouldContinue(state: State): "executor" | "finalizer" {
  if (state.currentStep < state.plan.steps.length) {
    return "executor";
  }
  return "finalizer";
}
```

Il grafo la usa due volte, dopo il planner e dopo ogni passo dell'executor:

```ts
export const planExecuteAgent = new StateGraph(PlanExecuteState)
  .addNode("planner", planner)
  .addNode("executor", executor)
  .addNode("finalizer", finalizer)
  .addEdge(START, "planner")
  .addConditionalEdges("planner", shouldContinue, ["executor", "finalizer"])
  .addConditionalEdges("executor", shouldContinue, ["executor", "finalizer"])
  .addEdge("finalizer", END)
  .compile();
```

L'arco condizionale da `executor` verso `executor` è un **ciclo**: il nodo riparte finché `currentStep` non raggiunge il numero di passi. Lo stesso controllo dopo il planner gestisce il caso di un piano vuoto, che va dritto al finalizer.

Ogni passo del piano è un'esecuzione separata del nodo `executor`. Per evitare cicli infiniti, il grafo conta i nodi che esegue uno dopo l'altro e si ferma con un `GraphRecursionError` quando raggiunge un limite, che per default è 25. Contando anche planner e finalizer, un piano con più di 22 passi lo raggiungerebbe: in quel caso alza il limite con `planExecuteAgent.invoke({ task }, { recursionLimit: 50 })`.

## Eseguire l'agente

[02-run-agent.ts](./esempi/02-run-agent.ts) esegue l'agente su tre compiti:

1. un'analisi delle vendite: fatturato annuale e crescita da Q1 a Q4
2. un confronto con il settore: le vendite di Q4 confrontate con la crescita media del settore
3. un report completo: vendite di tutti i trimestri, crescita, confronto con le tendenze del mercato e un executive summary

Per avviare l'agente basta il compito: il planner imposta gli altri campi dello stato.

```ts
const result = await planExecuteAgent.invoke({ task });
```

Durante l'esecuzione vedrai il piano, poi ogni passo con il tool usato, gli argomenti e il risultato, e infine la risposta finale. Alla fine l'esempio stampa la struttura del piano dell'ultimo compito, passo per passo, con il risultato di ciascuno.

Il piano lo scrive il modello, quindi cambia da un'esecuzione all'altra.

## Vantaggi e limiti

I vantaggi:

- **struttura chiara**: conosci tutto il workflow fin dall'inizio
- **prevedibilità**: meno sorprese durante l'esecuzione
- **efficienza**: nessuna ripianificazione tra un passo e l'altro
- **tracciabilità**: sai sempre quale passo è in esecuzione
- **debug più semplice**: se qualcosa va storto, sai in quale passo
- **stime**: dal piano puoi stimare tempi e costi

I limiti:

- **rigidità**: il piano non si adatta se la situazione cambia
- **costo iniziale**: la pianificazione richiede tempo prima di ogni azione
- **pianificazione eccessiva**: il piano può prevedere passi inutili
- **qualità del piano**: un piano sbagliato porta a un'esecuzione sbagliata

## Buone pratiche

1. **Descrivi bene il compito**: una descrizione migliore produce un piano migliore.
2. **Usa l'output strutturato**: uno schema Zod per il piano, come in questo capitolo.
3. **Scegli la giusta granularità**: passi né troppo minuti né troppo generici.
4. **Fai conoscere i tool al planner**: il piano deve sapere quali strumenti ha a disposizione.
5. **Gestisci gli errori**: decidi cosa succede se un passo fallisce.
6. **Registra i progressi**: tieni traccia del passo in esecuzione.
7. **Valida il piano**: controlla che sia sensato prima di eseguirlo.

## Varianti avanzate

L'agente di questo capitolo usa la variante più semplice: pianifica, esegui tutti i passi, finalizza. Esistono varianti più flessibili.

**Ripianificazione.** Dopo ogni passo l'agente controlla se è andato a buon fine. Se no, ripianifica i passi che restano. In un grafo LangGraph basta un arco condizionale in più: dopo l'executor, invece di tornare sempre all'executor, il grafo può tornare al planner, che riceve i risultati ottenuti finora.

```text
Pianifica → esegui il passo 1 → [riuscito?]
                                  ├─→ sì: continua con il passo successivo
                                  └─→ no: ripianifica i passi che restano
```

**Esecuzione in parallelo.** I passi indipendenti si possono eseguire insieme:

```text
Step 1: Fetch data source A
Step 2: Fetch data source B   ← può partire insieme al passo 1
Step 3: Combine A and B       ← dipende dai passi 1 e 2
```

**Pianificazione gerarchica.** Un piano ad alto livello, in cui ogni passo viene scomposto in un sotto-piano più dettagliato prima di essere eseguito.

**Piani condizionali.** Piani con delle diramazioni:

```text
Step 1:  Check data quality
Step 2a: If quality > 90%, proceed with analysis
Step 2b: If quality < 90%, clean data first
Step 3:  Continue with rest of plan
```

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Plan-and-Execute | Prima il piano completo, poi l'esecuzione un passo alla volta | `planner` → `executor` → `finalizer` |
| Schema del piano | La forma che il piano deve avere | `z.object({ task, steps })` |
| Output strutturato | Il modello risponde con un oggetto validato dallo schema | `llm.withStructuredOutput(ExecutionPlan, { method: "jsonSchema" })` |
| Tool dal nome | Il piano indica i tool per nome, una tabella porta al tool | `toolsByName[step.toolNeeded]` |
| Argomenti dei tool | Il modello li scrive usando lo schema del tool | `llm.withStructuredOutput(selectedTool.schema, ...)` |
| Progressi | L'indice del passo corrente e i risultati raccolti | `currentStep`, `stepResults` |
| Ciclo | Un arco condizionale fa ripartire l'executor finché restano passi | `.addConditionalEdges("executor", shouldContinue, [...])` |
| Calcoli sicuri | Espressioni valutate con mathjs, errori restituiti come testo | `evaluate(expression)` |

## Prossimi passi

Abbiamo visto due modi di organizzare il lavoro di un agente:

- **capitolo 12**: ReAct, che decide un passo alla volta
- **capitolo 13**: Plan-and-Execute, che pianifica tutto all'inizio

Nessuno dei due, però, controlla la qualità del proprio risultato. Nel **capitolo 14** vedremo il pattern Reflection (autocritica): un agente riflessivo valuta la propria risposta e la migliora in più giri.

---

**Capitolo precedente**: [Capitolo 12 - Agente ReAct](../12-agente-react/)
**Capitolo successivo**: [Capitolo 14 - Agenti riflessivi](../14-agenti-riflessivi/): impara a costruire agenti che criticano e migliorano il proprio lavoro.
