# Capitolo 2: Grafi di workflow semplici

Prima di passare agli agenti AI con i tool, dobbiamo capire il mattone fondamentale di LangGraph: il **grafo**.

Un grafo rappresenta un workflow come una serie di passi collegati (i **nodi**) e di transizioni tra un passo e l'altro (gli **archi**, in inglese _edge_). Pensalo come un diagramma di flusso che il tuo codice può eseguire.

**In questo capitolo non ci sono LLM né AI**: solo la meccanica dei workflow.

## Cosa imparerai

Alla fine del capitolo saprai:

- creare uno `StateGraph` e definire la struttura dello stato con `Annotation`
- scrivere funzioni nodo che leggono lo stato e lo aggiornano
- collegare i nodi con gli archi per creare un workflow lineare
- eseguire un grafo e capire come lo stato lo attraversa
- seguire l'evoluzione dello stato da un nodo all'altro

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/02-grafi-di-workflow-semplici/esempi/01-run-workflow.ts
npx tsx chapters/02-grafi-di-workflow-semplici/esempi/02-state-evolution.ts
npx tsx chapters/02-grafi-di-workflow-semplici/esempi/03-draw-graph.ts
```

Gli esempi di questo capitolo non chiamano nessun modello, quindi non serve una API key.

| File | Contenuto |
|---|---|
| [article-graph.ts](./esempi/article-graph.ts) | Lo stato, i tre nodi e il grafo. Gli altri file lo importano |
| [01-run-workflow.ts](./esempi/01-run-workflow.ts) | Esegue il workflow su tre articoli diversi |
| [02-state-evolution.ts](./esempi/02-state-evolution.ts) | Chiama i nodi a mano per mostrare come cambia lo stato |
| [03-draw-graph.ts](./esempi/03-draw-graph.ts) | Stampa il grafo come diagramma Mermaid |

## Concetti chiave

### 1. StateGraph

Uno `StateGraph` è un grafo in cui ogni nodo può leggere e modificare uno **stato condiviso**. Lo stato attraversa il grafo durante l'esecuzione.

Immagina una catena di montaggio:

- lo **stato** è il prodotto in costruzione
- i **nodi** sono le postazioni di lavoro che modificano il prodotto
- gli **archi** sono i nastri trasportatori che spostano il prodotto da una postazione all'altra

### 2. Stato

Lo stato si definisce con `Annotation.Root`, che stabilisce:

- quali campi ha lo stato
- il tipo di ogni campo
- facoltativamente, come combinare i nuovi valori di un campo con quelli vecchi (con un _reducer_, che vedremo nei prossimi capitoli)

Dalla definizione TypeScript ricava due tipi: `typeof ArticleState.State`, lo stato completo che ogni nodo riceve, e `typeof ArticleState.Update`, l'aggiornamento parziale che un nodo restituisce.

### 3. Nodi

I nodi sono funzioni che:

- ricevono lo stato corrente
- svolgono un lavoro
- restituiscono un aggiornamento dello stato

### 4. Archi

Gli archi definiscono il flusso tra i nodi:

- un **arco normale** va sempre dal nodo A al nodo B
- un **arco condizionale** sceglie il nodo successivo in base allo stato (lo vedremo nel [capitolo 3](../03-archi-condizionali/))

### 5. START e END

`START` e `END` sono due nodi virtuali: rappresentano il punto di ingresso e il punto di uscita del grafo.

### 6. Merge dello stato

Quando un nodo restituisce un aggiornamento, il grafo lo unisce allo stato esistente (il _merge_), invece di sostituirlo per intero. Così ogni nodo contribuisce un pezzo alla volta al risultato finale.

## L'esempio: un workflow che elabora articoli

Costruiamo un workflow in tre passi che elabora un articolo:

```mermaid
graph LR
  START([START]) --> extract_info --> analyze_content --> generate_summary --> END([END])
```

Tutto il codice di questa sezione è in [article-graph.ts](./esempi/article-graph.ts).

### Passo 1: definire lo stato

Lo stato contiene il testo dell'articolo e le informazioni che i nodi ne ricavano man mano:

```ts
export const ArticleState = Annotation.Root({
  articleText: Annotation<string>, // input
  wordCount: Annotation<number>,   // calcolato da extract_info
  topic: Annotation<string>,       // calcolato da analyze_content
  summary: Annotation<string>,     // output, calcolato da generate_summary
});
```

### Passo 2: definire i nodi

Ogni nodo è una funzione che riceve lo stato e restituisce **solo i campi che vuole aggiornare**.

**Nodo 1, `extract_info`**: conta le parole dell'articolo.

```ts
export function extractInfo(state: ArticleStateType): ArticleStateUpdate {
  const wordCount = state.articleText.split(/\s+/).filter(Boolean).length;
  return { wordCount };
}
```

**Nodo 2, `analyze_content`**: individua l'argomento dell'articolo cercando alcune parole chiave (`technology`, `science`, `market` e così via).

**Nodo 3, `generate_summary`**: legge `wordCount` e `topic`, scritti dai nodi precedenti, e compone un riassunto.

In un'applicazione reale, gli ultimi due nodi chiamerebbero un LLM. Lo faremo nel capitolo 4: per ora ci concentriamo su come funzionano i grafi.

### Passo 3: costruire il grafo

Costruire un grafo richiede quattro operazioni:

1. **creare uno `StateGraph`**, passandogli la definizione dello stato
2. **aggiungere i nodi**, registrando ogni funzione con un nome
3. **aggiungere gli archi**, che stabiliscono l'ordine di esecuzione
4. **compilare**, per ottenere un grafo eseguibile

```ts
export const graph = new StateGraph(ArticleState)
  .addNode("extract_info", extractInfo)
  .addNode("analyze_content", analyzeContent)
  .addNode("generate_summary", generateSummary)
  .addEdge(START, "extract_info")
  .addEdge("extract_info", "analyze_content")
  .addEdge("analyze_content", "generate_summary")
  .addEdge("generate_summary", END)
  .compile();
```

I metodi si concatenano: ogni `addNode` e `addEdge` restituisce il builder stesso. Questo permette anche a TypeScript di conoscere i nomi dei nodi, e di segnalare un errore se un arco punta a un nodo che non esiste.

### Visualizzare il grafo

[03-draw-graph.ts](./esempi/03-draw-graph.ts) stampa il grafo come diagramma [Mermaid](https://mermaid.js.org/). Incolla l'output su [mermaid.live](https://mermaid.live) per vederlo, oppure in un blocco ` ```mermaid ` di un file Markdown su GitHub.

### Passo 4: eseguire il workflow

[01-run-workflow.ts](./esempi/01-run-workflow.ts) esegue il grafo su tre articoli: uno di tecnologia, uno di scienza e uno breve di economia.

```ts
const finalState = await graph.invoke({ articleText });
```

Ecco cosa succede durante `invoke()`:

1. il grafo parte da `START`, con lo stato iniziale che contiene solo `articleText`
2. passa al nodo `extract_info`, che riceve lo stato e restituisce `wordCount`; il grafo unisce l'aggiornamento allo stato
3. passa ad `analyze_content`, che riceve lo stato aggiornato e restituisce `topic`; il grafo lo unisce allo stato
4. passa a `generate_summary`, che restituisce `summary`; il grafo lo unisce allo stato
5. raggiunge `END` e restituisce lo stato finale

`invoke()` restituisce una `Promise`, quindi va usato con `await`: in LangGraph.js l'esecuzione di un grafo è sempre asincrona, anche quando i nodi non lo sono.

## Come evolve lo stato

[02-state-evolution.ts](./esempi/02-state-evolution.ts) chiama i tre nodi a mano, senza grafo, e dopo ogni nodo fa lo stesso merge che farebbe il grafo:

```ts
const update = node(state);
state = { ...state, ...update };
```

L'output mostra lo stato che si arricchisce di un campo a ogni passo:

```text
Initial state:          { articleText }
After extractInfo:      { articleText, wordCount }
After analyzeContent:   { articleText, wordCount, topic }
After generateSummary:  { articleText, wordCount, topic, summary }
```

**Il punto chiave**: ogni nodo restituisce solo i campi che aggiorna, e il grafo li unisce allo stato esistente.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| StateGraph | Il contenitore del workflow; gestisce il passaggio dello stato tra i nodi | `new StateGraph(ArticleState)` |
| Stato | La struttura dei dati che attraversa il grafo; ogni nodo la riceve | `Annotation.Root({ ... })` |
| Nodi | Funzioni che ricevono lo stato e restituiscono un aggiornamento parziale | `.addNode(name, fn)` |
| Archi | L'ordine di esecuzione; un arco normale va sempre da A a B | `.addEdge(from, to)` |
| START e END | I punti di ingresso e di uscita | `START`, `END` |
| Esecuzione | Si compila il builder, poi si invoca il grafo | `.compile()`, `await graph.invoke(...)` |
| Merge | Il grafo unisce ogni aggiornamento allo stato esistente | `{ ...state, ...update }` |

## Prossimi passi

In questo capitolo abbiamo costruito un workflow lineare, `A → B → C → END`. Nei prossimi capitoli vedremo:

- **Capitolo 3**: come aggiungere logica condizionale, con i workflow che si diramano
- **Capitolo 4**: come chiamare un LLM dai nodi di un grafo
- **Capitoli 5 e 6**: come dare dei tool a un LLM e farglieli usare in automatico

Tutto però si regge su questi tre fondamenti: **stato, nodi e archi**.

---

**Capitolo successivo**: [Capitolo 3 - Archi condizionali](../03-archi-condizionali/): impara ad aggiungere logica decisionale ai tuoi workflow.
