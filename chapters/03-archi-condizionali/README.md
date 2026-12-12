# Capitolo 3: Archi condizionali

Nel [capitolo 2](../02-grafi-di-workflow-semplici/) abbiamo costruito workflow con **archi normali**, che vanno sempre dal nodo A al nodo B.

E se volessimo che il workflow prendesse delle decisioni? Se volessimo andare verso nodi diversi in base allo stato corrente? È qui che entrano in gioco gli **archi condizionali**.

**Anche in questo capitolo niente LLM**: ci concentriamo ancora sulla meccanica dei grafi.

## Cosa imparerai

Alla fine del capitolo saprai:

- distinguere un arco normale da un arco condizionale
- scrivere funzioni di routing che leggono lo stato e decidono quale strada prendere
- usare `addConditionalEdges()` per aggiungere una diramazione al grafo
- costruire workflow con 2, 3 o più strade possibili
- terminare un workflow in anticipo, andando direttamente a `END`

## Eseguire gli esempi

Dalla cartella principale del repository, dopo aver eseguito `npm install`:

```bash
npx tsx chapters/03-archi-condizionali/esempi/01-request-router.ts
npx tsx chapters/03-archi-condizionali/esempi/02-content-moderation.ts
npx tsx chapters/03-archi-condizionali/esempi/03-route-to-end.ts
```

Non serve una API key: nessun esempio chiama un modello.

| File | Contenuto |
|---|---|
| [01-request-router.ts](./esempi/01-request-router.ts) | Smista le richieste di assistenza tra 2 strade: urgente o normale |
| [02-content-moderation.ts](./esempi/02-content-moderation.ts) | Modera dei contenuti, con 3 strade: approvare, segnalare, rifiutare |
| [03-route-to-end.ts](./esempi/03-route-to-end.ts) | Valida un ordine e, se non è valido, termina subito il workflow |

## Arco normale e arco condizionale

Un **arco normale** va **sempre** da `node_a` a `node_b`. Non prende decisioni: il flusso è lineare.

```ts
builder.addEdge("node_a", "node_b");
```

Un **arco condizionale** chiama una funzione di routing per decidere dove andare. Così il grafo può prendere strade diverse in base allo stato.

```ts
builder.addConditionalEdges(
  "node_a",        // nodo di partenza
  routingFunction, // funzione che decide dove andare
  {                // path map: valore restituito → nodo di destinazione
    option1: "node_b",
    option2: "node_c",
  },
);
```

## La funzione di routing

Una funzione di routing:

1. riceve lo stato corrente
2. lo esamina
3. restituisce una stringa che indica quale strada prendere

```ts
function routingFunction(state: State): "path1" | "path2" {
  return someCondition(state) ? "path1" : "path2";
}
```

Il tipo restituito, `"path1" | "path2"`, è un'unione di tipi letterali: elenca tutte e sole le stringhe valide. Se la funzione restituisce una stringa fuori dall'elenco, per esempio per un errore di battitura, TypeScript la segnala prima ancora di eseguire il codice.

**Il punto chiave**: ogni valore restituito deve corrispondere a una delle chiavi della path map.

## Esempio 1: smistare le richieste di assistenza

Costruiamo un workflow che smista le richieste dei clienti in base alla priorità:

```mermaid
graph LR
  START([START]) --> classify_request
  classify_request -.-> handle_urgent --> END([END])
  classify_request -.-> handle_normal --> END
```

Nei diagrammi, le frecce tratteggiate sono gli archi condizionali.

Tutto il codice è in [01-request-router.ts](./esempi/01-request-router.ts).

### Passo 1: lo stato

```ts
const RequestState = Annotation.Root({
  requestText: Annotation<string>,
  priority: Annotation<"urgent" | "normal">,
  response: Annotation<string>,
});
```

Anche il campo `priority` usa un'unione di tipi letterali: può valere solo `"urgent"` o `"normal"`.

### Passo 2: i nodi

- **`classify_request`** cerca nel testo alcune parole chiave (`urgent`, `emergency`, `asap` e altre) e imposta `priority`. In un'applicazione reale potresti usare un LLM; lo faremo nel capitolo 4.
- **`handle_urgent`** risponde che la richiesta è stata inoltrata al team senior.
- **`handle_normal`** risponde che è stato aperto un ticket.

### Passo 3: la funzione di routing

Questo è il **componente chiave** degli archi condizionali. Il grafo la chiama subito dopo `classify_request`:

```ts
function routeRequest(state: State): "handle_urgent" | "handle_normal" {
  return state.priority === "urgent" ? "handle_urgent" : "handle_normal";
}
```

### Passo 4: il grafo

```ts
const graph = new StateGraph(RequestState)
  .addNode("classify_request", classifyRequest)
  .addNode("handle_urgent", handleUrgent)
  .addNode("handle_normal", handleNormal)
  .addEdge(START, "classify_request")
  .addConditionalEdges("classify_request", routeRequest, {
    handle_urgent: "handle_urgent",
    handle_normal: "handle_normal",
  })
  .addEdge("handle_urgent", END)
  .addEdge("handle_normal", END)
  .compile();
```

Da `classify_request` non parte un arco normale ma uno condizionale. Entrambe le strade poi finiscono in `END`.

### Passo 5: provare le due strade

L'esempio esegue il grafo due volte: con una richiesta urgente (_"URGENT! My account is locked…"_), che passa da `handle_urgent`, e con una domanda sulla fatturazione, che passa da `handle_normal`. Nell'output vedrai i messaggi dei nodi nell'ordine in cui vengono eseguiti, compreso quello della funzione di routing.

## Esempio 2: routing a più vie

Gli archi condizionali non sono limitati a due strade. Questo sistema di moderazione dei contenuti ne ha **tre**:

```mermaid
graph LR
  START([START]) --> check_content
  check_content -.-> approve_content --> END([END])
  check_content -.-> flag_for_review --> END
  check_content -.-> reject_content --> END
```

Il codice è in [02-content-moderation.ts](./esempi/02-content-moderation.ts).

Il nodo `check_content` imposta `moderationResult`:

- `"rejected"` se il testo contiene parole vietate (`spam`, `scam`, `fraud`)
- `"flagged"` se contiene espressioni sospette (`buy now`, `click here`)
- `"approved"` in tutti gli altri casi

La funzione di routing usa uno `switch` su `moderationResult`:

```ts
function routeContent(state: State): "approve_content" | "flag_for_review" | "reject_content" {
  switch (state.moderationResult) {
    case "approved":
      return "approve_content";
    case "flagged":
      return "flag_for_review";
    case "rejected":
      return "reject_content";
  }
}
```

Lo `switch` non ha un ramo `default`, eppure TypeScript lo accetta: sa che `moderationResult` può avere solo quei tre valori, e che quindi ogni caso è coperto. Se un giorno aggiungessi un quarto valore allo stato, TypeScript segnalerebbe che la funzione non restituisce più sempre un valore.

Qui ogni valore restituito coincide già con il nome di un nodo, quindi la path map può essere un semplice elenco dei nodi di destinazione:

```ts
.addConditionalEdges("check_content", routeContent, [
  "approve_content",
  "flag_for_review",
  "reject_content",
])
```

L'esempio prova tutte e tre le strade: un post su un blog viene approvato, un'offerta con _"Click here to buy now"_ viene segnalata e un messaggio di spam viene rifiutato.

## Esempio 3: terminare il workflow in anticipo

`END` è una destinazione come le altre: una funzione di routing può restituirlo per fermare il grafo senza eseguire altri nodi.

```mermaid
graph LR
  START([START]) --> validate_order
  validate_order -.-> process_order --> END([END])
  validate_order -.-> END
```

In [03-route-to-end.ts](./esempi/03-route-to-end.ts), se l'ordine non è valido il grafo si ferma subito dopo `validate_order`:

```ts
function routeOrder(state: State): "process_order" | typeof END {
  return state.isValid ? "process_order" : END;
}

// ...
.addConditionalEdges("validate_order", routeOrder, ["process_order", END])
```

`typeof END` è il tipo della costante `END`. Il suo valore è la stringa `"__end__"`, ma è meglio usare sempre la costante.

## Come funziona un arco condizionale

Ecco cosa succede, passo per passo, quando il grafo incontra un arco condizionale:

1. esegue il nodo di partenza (per esempio `check_content`), che aggiorna lo stato
2. chiama la funzione di routing con lo stato aggiornato
3. la funzione esamina lo stato e restituisce una stringa (per esempio `"approve_content"`)
4. il grafo cerca quella stringa nella path map e trova il nodo di destinazione
5. passa a quel nodo e prosegue l'esecuzione

Con l'esempio della moderazione: lo stato contiene `moderationResult: "approved"`, quindi `routeContent` restituisce `"approve_content"`, il grafo esegue `approve_content` e infine arriva a `END`.

### A cosa serve la path map

La path map è facoltativa: se la ometti, il grafo usa direttamente come destinazione il nome restituito dalla funzione di routing, e l'esecuzione funziona lo stesso.

Senza path map, però, il grafo non sa in anticipo quali sono le destinazioni possibili. Quando lo disegni, collega il nodo di partenza a **tutti** gli altri nodi, compreso `END`. Passare la path map, come oggetto o come elenco, rende il diagramma fedele al workflow reale.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Arco condizionale | Sceglie il nodo successivo in base allo stato | `.addConditionalEdges(source, fn, pathMap)` |
| Funzione di routing | Riceve lo stato e restituisce il nome della strada da prendere | `(state) => "path1" \| "path2"` |
| Path map | Collega ogni valore restituito a un nodo; può essere un oggetto o un elenco | `{ urgent: "handle_urgent" }` oppure `["a", "b"]` |
| Unione di tipi letterali | Elenca le stringhe valide, così TypeScript segnala gli errori | `"urgent" \| "normal"` |
| Terminare in anticipo | La funzione di routing restituisce `END` | `return END;` |

Usa un arco condizionale quando devi:

- scegliere la strada in base a un valore dello stato (priorità, categoria, punteggio…)
- gestire casi diversi con logiche diverse
- decidere in base al risultato di un nodo precedente
- fermare il workflow quando non c'è più niente da fare

## Prossimi passi

Finora abbiamo visto:

- **capitolo 1**: i concetti della GenAI
- **capitolo 2**: i workflow di base, con gli archi normali
- **capitolo 3**: le diramazioni, con gli archi condizionali

Nei prossimi capitoli impareremo a:

- **capitolo 4**: chiamare un LLM dai nodi, anche per decidere la strada da prendere
- **capitoli 5 e 6**: dare dei tool a un LLM e farglieli usare in automatico

Gli archi condizionali sono fondamentali per costruire agenti capaci di prendere decisioni.

---

**Capitolo precedente**: [Capitolo 2 - Grafi di workflow semplici](../02-grafi-di-workflow-semplici/)
**Capitolo successivo**: [Capitolo 4 - Chiamare gli LLM nei grafi](../04-Calling%20LLMs%20in%20Graphs/): impara a integrare l'AI nei tuoi workflow.
