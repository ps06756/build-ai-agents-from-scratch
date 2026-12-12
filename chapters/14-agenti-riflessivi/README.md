# Capitolo 14: Agenti riflessivi

Il pattern **Reflection** (autocritica) crea agenti capaci di criticare e migliorare il proprio lavoro. Un agente che lo usa, un **agente riflessivo**, non si ferma alla prima risposta: la rilegge, ne trova i punti deboli e la riscrive.

È un pattern utile quando la qualità conta più della velocità. In questo capitolo costruiamo un agente che scrive codice TypeScript, lo valuta con dei punteggi e lo migliora finché non è pronto per la produzione.

## Cosa imparerai

Alla fine del capitolo saprai:

- spiegare il pattern Reflection e quando conviene usarlo
- costruire con LangGraph un ciclo che genera, critica e migliora un risultato
- ottenere una critica strutturata, con punteggi di qualità, grazie a uno schema Zod e a `withStructuredOutput()`
- validare il codice generato con un tool, senza mai eseguirlo
- fermare il ciclo quando la qualità basta o quando si raggiunge il numero massimo di iterazioni
- bilanciare la qualità con il costo delle chiamate al modello

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/14-agenti-riflessivi/esempi/01-code-checker.ts
npx tsx --env-file=.env chapters/14-agenti-riflessivi/esempi/02-sales-summary.ts
npx tsx --env-file=.env chapters/14-agenti-riflessivi/esempi/03-binary-search.ts
```

Il primo esempio non chiama nessun modello e non richiede una API key. Gli altri due chiamano Claude: copia `.env.example` in `.env` e inserisci la tua API key. Nello stesso file puoi scegliere il modello con `ANTHROPIC_MODEL`.

| File | Contenuto |
|---|---|
| [code-checker.ts](./esempi/code-checker.ts) | Il tool che controlla il codice TypeScript senza eseguirlo |
| [reflection-agent.ts](./esempi/reflection-agent.ts) | Lo schema della critica, lo stato, i nodi e il grafo dell'agente. Gli esempi 2 e 3 lo importano |
| [01-code-checker.ts](./esempi/01-code-checker.ts) | Prova il tool su tre frammenti di codice scritti a mano |
| [02-sales-summary.ts](./esempi/02-sales-summary.ts) | L'agente scrive una funzione che riassume dei dati di vendita; stampa l'andamento dei punteggi |
| [03-binary-search.ts](./esempi/03-binary-search.ts) | L'agente implementa una ricerca binaria; stampa il riepilogo del miglioramento e la storia completa delle critiche |

## Che cos'è la Reflection

Nel pattern Reflection l'agente:

1. **genera** una prima risposta
2. **riflette** sul proprio output, cioè lo critica
3. **migliora** la risposta in base alla critica
4. **ripete** finché il risultato è soddisfacente o finché raggiunge il numero massimo di iterazioni

Ecco come può procedere, iterazione dopo iterazione:

```
Iterazione 1:
  Genera:   [risposta di base]
  Riflette: "Va bene, ma manca di dettagli e contiene errori"

Iterazione 2:
  Genera:   [risposta migliorata]
  Riflette: "Meglio, ma servono più esempi"

Iterazione 3:
  Genera:   [risposta rifinita]
  Riflette: "Completa e corretta"
  Fine
```

Perché funziona:

- **l'agente si corregge da solo**: rilegge il proprio lavoro e trova i propri errori
- **la qualità sale a ogni giro**: ogni bozza parte dalla precedente e dalle sue critiche
- **la critica segue dei criteri**: correttezza, completezza, chiarezza, esempi, casi limite
- **non serve una persona durante il ciclo**: la revisione la fa il modello

## Il ciclo di Reflection

```mermaid
graph LR
  START([START]) --> generator --> reflector
  reflector -.->|improve| generator
  reflector -.->|finalize| finalizer --> END([END])
```

Le frecce tratteggiate sono archi condizionali: dopo ogni critica, il grafo decide se tornare al generatore o chiudere.

I componenti sono quattro:

1. **Il generatore** crea la risposta. Alla prima iterazione parte da zero; alle successive parte dalla bozza precedente e dalle critiche ricevute.
2. **Il revisore** (il _reflector_) analizza l'output, ne elenca i punti di forza e di debolezza, suggerisce miglioramenti precisi e decide se il risultato basta.
3. **Lo schema della critica** dà una forma fissa al feedback: punteggi, elenchi, un verdetto finale.
4. **Il controllo delle iterazioni** ferma il ciclo quando la qualità è sufficiente o quando si raggiunge il limite, così il ciclo non va avanti all'infinito.

## L'agente di questo capitolo

Il nostro agente riceve un compito di programmazione, per esempio _"implementa una ricerca binaria"_, e restituisce del codice TypeScript rivisto più volte. Tutto il codice dell'agente è in [reflection-agent.ts](./esempi/reflection-agent.ts).

### Passo 1: lo schema della critica

La critica è un output strutturato: un oggetto con quattro punteggi da 1 a 10, tre elenchi e un verdetto.

```ts
const score = (description: string) => z.number().int().min(1).max(10).describe(description);

export const CodeReflectionSchema = z
  .object({
    correctnessScore: score("Score from 1-10 for correctness (Does it work? Any bugs?)"),
    qualityScore: score("Score from 1-10 for code quality (Readability, efficiency, best practices)"),
    completenessScore: score("Score from 1-10 for completeness (Handles edge cases? Has error handling?)"),
    documentationScore: score("Score from 1-10 for documentation (Comments, JSDoc, clarity)"),
    strengths: z.array(z.string()).describe("What the code does well (2-4 points)"),
    weaknesses: z.array(z.string()).describe("What needs improvement (2-4 points)"),
    specificImprovements: z.array(z.string()).describe("Concrete, actionable improvements to make (3-5 specific suggestions)"),
    isProductionReady: z.boolean().describe("True if code meets professional standards (all scores >= 8)"),
  })
  .describe("Structured reflection on generated code.");

export type CodeReflection = z.infer<typeof CodeReflectionSchema>;
```

- `z.number().int().min(1).max(10)` accetta solo interi da 1 a 10.
- `.describe()` aggiunge una descrizione al campo: il modello la legge e capisce cosa deve scrivere.
- `z.infer` ricava dallo schema il tipo TypeScript `CodeReflection`, così non devi scriverlo due volte.

Il punteggio complessivo è la media dei quattro punteggi. Lo calcola una semplice funzione, `averageScore(reflection)`.

Una critica strutturata ha dei vantaggi rispetto a un commento libero:

- i punteggi sono **coerenti** tra un'iterazione e l'altra
- il feedback è **specifico**, perché lo schema chiede miglioramenti concreti
- i progressi sono **misurabili**: puoi confrontare i numeri
- i criteri sono **chiari**: lo schema dice cosa rende "buono" il codice

### Passo 2: lo stato

```ts
export const ReflectionState = Annotation.Root({
  task: Annotation<string>,
  currentCode: Annotation<string>,
  reflection: Annotation<CodeReflection | undefined>,
  iteration: Annotation<number>({
    reducer: (_current, update) => update,
    default: () => 0,
  }),
  allReflections: Annotation<CodeReflection[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
  finalCode: Annotation<string>,
});
```

- `reflection` è l'ultima critica. Vale `undefined` finché il revisore non ha lavorato almeno una volta.
- `iteration` conta le bozze scritte finora. Il valore di `default` permette di non passarlo all'avvio.
- `allReflections` conserva la storia delle critiche. Il suo _reducer_ unisce l'elenco esistente con quello nuovo, quindi il revisore restituisce solo la critica appena fatta, `[reflection]`, e il grafo la aggiunge in fondo.

Grazie ai valori predefiniti, per avviare l'agente basta il compito:

```ts
const result = await reflectionAgent.invoke({ task });
```

### Passo 3: il nodo `generator`

Il generatore usa due prompt diversi:

- alla prima iterazione chiede di scrivere il codice da zero, con gestione degli errori, commenti JSDoc, tipi precisi e niente `import`
- alle iterazioni successive passa al modello il codice attuale, i punti deboli e i miglioramenti suggeriti, e chiede di applicarli tutti

```ts
if (state.reflection === undefined) {
  // first draft
} else {
  const { reflection } = state;
  // improve the code using reflection.weaknesses and reflection.specificImprovements
}
```

Dopo il controllo `state.reflection === undefined`, nel ramo `else` TypeScript sa che la critica esiste: puoi usarne i campi senza altri controlli.

La risposta del modello si legge con `response.text`, che restituisce solo le parti testuali del messaggio. Anche se il modello chiede di restituire solo codice, a volte lo racchiude in un blocco Markdown; la funzione `extractCode()` lo toglie.

### Passo 4: validare il codice senza eseguirlo

Prima di chiedere una critica al modello, il revisore controlla il codice con un tool, `run_code_check`, definito in [code-checker.ts](./esempi/code-checker.ts). È il pattern "Reflection con tool": un controllo oggettivo affianca il giudizio del modello.

Il codice generato da un modello va trattato come codice di cui non ti fidi. Per questo il tool **non lo esegue mai**: niente `eval`, niente `new Function`. Fa invece due controlli statici:

1. **il compilatore TypeScript** analizza il codice in modalità `strict` e ne segnala gli errori di sintassi e di tipo
2. **alcuni controlli sul testo** cercano problemi di stile: blocchi `catch` vuoti, il tipo `any`, funzioni senza JSDoc, commenti `TODO` o `FIXME`

Per il compilatore usiamo il pacchetto `typescript`, già tra le dipendenze di sviluppo del progetto. Dalla versione 7 il compilatore è un programma nativo: il modulo `typescript/unstable/sync` lo avvia in un processo separato e comunica con lui. I file da controllare (un `tsconfig.json` e il codice) li passiamo con `createVirtualFileSystem`, quindi esistono solo in memoria:

```ts
const api = new API({
  cwd: PROJECT_DIR,
  fs: createVirtualFileSystem({
    [CONFIG_FILE]: JSON.stringify({ compilerOptions, files: ["solution.ts"] }),
    [SOURCE_FILE]: code,
  }),
});

const snapshot = api.updateSnapshot({ openProjects: [CONFIG_FILE] });
const project = snapshot.getProject(CONFIG_FILE);
if (!project) {
  return ["The TypeScript project could not be loaded"];
}
const syntactic = project.program.getSyntacticDiagnostics(SOURCE_FILE);
```

Come dice il nome, `unstable` è un'API che può ancora cambiare nelle prossime versioni di TypeScript.

Il controllo è avvolto in un tool con `tool()`, come nei capitoli precedenti. Il revisore però non lo affida al modello: lo chiama da solo, a ogni iterazione, con `runCodeCheck.invoke({ code })`. Lo stesso tool potrebbe anche essere dato a un modello con `bindTools()`.

Puoi provarlo senza API key con [01-code-checker.ts](./esempi/01-code-checker.ts), che controlla tre frammenti di codice. Per il secondo, per esempio, l'output è:

```
Issues found:
  - Compiler: line 3: TS2322 Type 'number' is not assignable to type 'string'.
  - Style: Uses the `any` type - prefer a precise type or `unknown`
  - Style: Functions should have JSDoc comments
```

Un controllo statico non dimostra che il codice faccia la cosa giusta. In un sistema reale potresti anche eseguire dei test, ma solo in un ambiente isolato, come un container senza accesso alla rete né ai tuoi file.

### Passo 5: il nodo `reflector`

Il revisore usa una versione del modello che risponde con un oggetto `CodeReflection`:

```ts
const reflectorLlm = llm.withStructuredOutput(CodeReflectionSchema, {
  name: "code_reflection",
  method: "jsonSchema",
});
```

Con `method: "jsonSchema"` la libreria usa gli output strutturati nativi di Claude: il modello risponde con un JSON conforme allo schema, e Zod lo valida. Il metodo predefinito, `"functionCalling"`, forza invece il modello a chiamare un tool, e questo non è compatibile con il ragionamento esteso (il _thinking_) che i modelli Claude più recenti, compreso quello predefinito del corso, hanno sempre attivo. Alcuni vincoli, come il minimo e il massimo dei punteggi, il formato JSON di Claude non li supporta: la libreria li sposta nella descrizione del campo, e Zod li controlla comunque sulla risposta.

Il revisore manda al modello un messaggio di sistema (system message) con i criteri di valutazione, poi il codice, il compito e il risultato del tool:

```ts
const checkResult = await runCodeCheck.invoke({ code: state.currentCode });

const reflection = await reflectorLlm.invoke([
  new SystemMessage(REVIEWER_PROMPT),
  new HumanMessage(`Review this TypeScript code: ...`),
]);

return { reflection, allReflections: [reflection] };
```

I criteri del messaggio di sistema sono:

- **1-3**: scarso (problemi gravi, non funziona, poco chiaro)
- **4-6**: accettabile (funziona ma va migliorato)
- **7-8**: buono (funziona bene, piccoli miglioramenti possibili)
- **9-10**: eccellente (pronto per la produzione)

Il verdetto `isProductionReady` lo decide il modello, seguendo la regola scritta nella descrizione del campo ("tutti i punteggi >= 8"). Se vuoi una regola rigida, puoi calcolarlo tu nel codice a partire dai punteggi.

### Passo 6: il nodo `finalizer` e la funzione di routing

Il nodo `finalizer` copia l'ultima versione del codice in `finalCode`.

La funzione di routing decide se migliorare ancora o chiudere:

```ts
function shouldContinue(state: State): "improve" | "finalize" {
  if (state.reflection?.isProductionReady) {
    return "finalize";
  }
  if (state.iteration >= MAX_ITERATIONS) {
    return "finalize";
  }
  return "improve";
}
```

Con `MAX_ITERATIONS = 4` l'agente scrive al massimo quattro bozze. Il limite è fondamentale: senza, un revisore mai soddisfatto terrebbe il ciclo aperto per sempre, e ogni giro costa due chiamate al modello.

### Passo 7: il grafo

```ts
export const reflectionAgent = new StateGraph(ReflectionState)
  .addNode("generator", generator)
  .addNode("reflector", reflector)
  .addNode("finalizer", finalizer)
  .addEdge(START, "generator")
  .addEdge("generator", "reflector")
  .addConditionalEdges("reflector", shouldContinue, {
    improve: "generator",
    finalize: "finalizer",
  })
  .addEdge("finalizer", END)
  .compile();
```

Il ciclo nasce dall'arco condizionale: il valore `"improve"` riporta il flusso al nodo `generator`, che si trova prima di `reflector`.

### Gli esempi 2 e 3

[02-sales-summary.ts](./esempi/02-sales-summary.ts) chiede una funzione che calcoli il fatturato totale e il valore medio degli ordini da un elenco di vendite. Alla fine stampa il codice finale e i punteggi di ogni iterazione.

[03-binary-search.ts](./esempi/03-binary-search.ts) chiede una ricerca binaria con gestione dei casi limite e un commento JSDoc completo, con esempi e analisi della complessità. Alla fine stampa il punteggio iniziale, quello finale e la differenza, poi la storia completa: punteggi, punti di forza, punti deboli e miglioramenti suggeriti di ogni iterazione.

Durante l'esecuzione vedrai i messaggi dei nodi, nell'ordine in cui vengono eseguiti: le bozze del generatore, il risultato del tool, i punteggi del revisore e la decisione della funzione di routing. Il numero di iterazioni e i punteggi cambiano da un'esecuzione all'altra.

## Varianti del pattern

### Su cosa riflettere

- **Contenuto**: è corretto? È completo? Risponde alla domanda?
- **Stile**: è chiaro? È ben strutturato? Il tono è adatto?
- **Aspetti tecnici**, per il codice: funziona? È efficiente? Gestisce i casi limite? È documentato?
- **Più criteri insieme**: correttezza e chiarezza, completezza e concisione, funzionalità e manutenibilità

I criteri dipendono dal compito. Qualche esempio:

| Compito | Criteri |
|---|---|
| Generazione di codice | Correttezza, efficienza, leggibilità, gestione degli errori, documentazione |
| Scrittura di un saggio | Chiarezza della tesi, argomenti a supporto, struttura, grammatica, interesse per chi legge |
| Analisi dei dati | Calcoli corretti, metriche complete, conclusioni utili, tabelle e grafici chiari, raccomandazioni concrete |

### Come organizzare il ciclo

1. **Ciclo semplice**: genera, critica e, se non basta, rigenera con il feedback.
2. **Critica strutturata**: dai un punteggio a ogni criterio e migliora quelli più bassi. È l'approccio di questo capitolo.
3. **Reflection con tool**: un tool verifica il risultato in modo oggettivo, come il nostro controllo statico.
4. **Reflection multi-agente**: un agente genera, un altro agente fa il critico.

### Tecniche avanzate

- **Riflessione esterna**: genera il codice, esegui i test in un ambiente isolato, critica i fallimenti e correggi il codice.
- **Più prospettive**: revisori diversi per aspetti diversi, per esempio uno tecnico, uno per lo stile e uno per il contenuto.
- **Riflessione comparativa**: genera più versioni, confrontale e combina le parti migliori.

## Quando usare la Reflection

È adatta per:

- generare contenuti di qualità, come saggi, report e documentazione
- generare e rifinire codice
- compiti creativi, come storie e progetti
- compiti con criteri di qualità soggettivi
- tutti i casi in cui la qualità conta più della velocità

È meno adatta per:

- domande semplici
- compiti con tempi stretti o applicazioni in tempo reale
- casi in cui la prima bozza basta già
- output molto vincolati
- applicazioni con un budget limitato

### Costo e qualità

Ogni iterazione costa due chiamate al modello: una per generare, una per criticare.

| Iterazioni | Chiamate al modello | Adatto per |
|---|---|---|
| 1 | 2 | Prototipi veloci |
| 2 | 4 | La maggior parte dei casi |
| 3 | 6 | Codice per la produzione |
| 4 o più | 8 o più | Sistemi critici |

Dopo qualche iterazione i miglioramenti tendono a ridursi. Per questo di solito bastano da 3 a 5 iterazioni.

### Confronto con gli altri pattern

| Aspetto | Reflection | ReAct | Plan-and-Execute |
|---|---|---|---|
| **Iterazioni** | Più bozze dello stesso risultato | Cicli di uso dei tool | Esecuzione lineare di un piano |
| **Obiettivo** | Qualità | Ragionamento | Struttura |
| **Autocritica** | Centrale | Assente | Assente |
| **Ideale per** | Output di alta qualità | Compiti a più passi | Workflow prevedibili |
| **Costo** | Alto (molte chiamate al modello) | Medio | Medio |
| **Velocità** | Lenta | Media | Veloce |

ReAct (Reasoning + Acting) e Plan-and-Execute (pianifica ed esegui) sono i pattern dei [capitoli 12](../12-agente-react/) e [13](../13-agente-piano-ed-esecuzione/).

### Vantaggi e limiti

Vantaggi:

- **qualità più alta**: il risultato migliora a ogni iterazione
- **autocorrezione**: l'agente trova i propri errori
- **autonomia**: non serve una persona durante il ciclo
- **trasparenza**: puoi seguire i miglioramenti, una critica dopo l'altra

Limiti:

- **costo**: molte chiamate al modello per ogni compito
- **tempo**: ogni iterazione richiede tempo
- **rendimenti decrescenti**: dopo qualche giro la qualità smette di crescere
- **eccesso di revisione**: l'agente può cambiare anche parti che andavano già bene
- **coerenza**: la qualità della critica può variare

### Buone pratiche

1. **Criteri chiari**: definisci cosa significa "buono".
2. **Feedback strutturato**: usa uno schema, così la critica ha sempre la stessa forma.
3. **Limite di iterazioni**: evita i cicli infiniti; di solito bastano da 3 a 5 iterazioni.
4. **Soglia di qualità**: definisci con precisione quando il risultato basta.
5. **Conserva le parti buone**: chiedi di correggere i difetti, non di riscrivere tutto.
6. **Miglioramenti mirati**: affronta problemi specifici.
7. **Segui i progressi**: tieni traccia dei punteggi di ogni iterazione.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Reflection | L'agente genera, critica il proprio lavoro e lo migliora | Ciclo `generator` → `reflector` → `generator` |
| Critica strutturata | Punteggi ed elenchi con una forma fissa | `CodeReflectionSchema` e `withStructuredOutput()` |
| Output strutturato nativo | Il modello risponde con un JSON conforme allo schema | `method: "jsonSchema"` |
| Validazione con un tool | Un controllo oggettivo, senza eseguire il codice | `runCodeCheck.invoke({ code })` |
| Storia delle critiche | Un reducer aggiunge ogni critica all'elenco | `current.concat(update)` |
| Controllo delle iterazioni | Si chiude quando il codice è pronto o al limite | `shouldContinue()` e `MAX_ITERATIONS` |

## Prossimi passi

Con questo capitolo hai visto tre pattern agentici completi:

- **capitolo 12**: ReAct, che alterna ragionamento e uso dei tool
- **capitolo 13**: Plan-and-Execute, che prima pianifica e poi esegue
- **capitolo 14**: Reflection, che critica e migliora il proprio lavoro

Questi pattern si possono combinare. Per esempio, un agente Plan-and-Execute può usare la Reflection per rivedere il risultato di ogni passo, e un agente ReAct può rileggere la propria risposta finale prima di restituirla.

Per esercitarti, prova a cambiare l'agente di questo capitolo:

- calcola `isProductionReady` nel codice, a partire dai punteggi, invece di lasciarlo decidere al modello
- aggiungi un criterio di valutazione, per esempio le prestazioni
- adatta il ciclo a un compito diverso dal codice, come scrivere un articolo, cambiando i prompt e lo schema della critica

---

**Capitolo precedente**: [Capitolo 13 - Agente piano ed esecuzione](../13-agente-piano-ed-esecuzione/)
**Capitolo successivo**: questo è l'ultimo capitolo del corso.
