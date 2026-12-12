# Capitolo 4: Chiamare gli LLM nei grafi

Finora abbiamo visto:

- **capitolo 2**: come costruire workflow di base con nodi e archi
- **capitolo 3**: come aggiungere diramazioni con gli archi condizionali

Però non abbiamo ancora usato l'AI. In questo capitolo impariamo a chiamare un **LLM** (Large Language Model) dai nodi di un grafo.

La meccanica dei grafi non cambia: stato, nodi e archi funzionano come prima. Cambia quello che succede dentro i nodi.

## Cosa imparerai

Alla fine del capitolo saprai:

- creare e configurare un modello con `ChatAnthropic`
- scrivere un prompt con un messaggio di sistema e un messaggio dell'utente
- chiamare un LLM dentro un nodo e salvare la risposta nello stato
- concatenare più chiamate all'LLM, passando i risultati attraverso lo stato
- usare la risposta di un LLM per decidere la strada da prendere con un arco condizionale
- controllare le risposte dell'LLM e gestire quelle inattese

## Eseguire gli esempi

Gli esempi di questo capitolo chiamano Claude, quindi serve una API key di Anthropic.

1. Dalla cartella principale del repository, esegui `npm install`.
2. Copia `.env.example` in `.env`:

   ```bash
   cp .env.example .env
   ```

3. Apri `.env` e inserisci la tua API key in `ANTHROPIC_API_KEY`. Con `ANTHROPIC_MODEL` puoi scegliere un altro modello. Non fare mai il commit del file `.env`.

Poi esegui gli esempi, sempre dalla cartella principale:

```bash
npx tsx --env-file=.env chapters/04-llm-nei-grafi/esempi/01-blog-generator.ts
npx tsx --env-file=.env chapters/04-llm-nei-grafi/esempi/02-support-ticket-router.ts
```

L'opzione `--env-file=.env` carica le variabili del file `.env` in `process.env` prima di eseguire lo script. Se la API key manca, l'esempio si ferma subito con l'errore `Anthropic API key not found`.

| File | Contenuto |
|---|---|
| [01-blog-generator.ts](./esempi/01-blog-generator.ts) | Genera un post per un blog con tre chiamate all'LLM in sequenza: titolo, testo, revisione |
| [02-support-ticket-router.ts](./esempi/02-support-ticket-router.ts) | L'LLM classifica un ticket di assistenza e un arco condizionale lo smista al reparto giusto |

Le risposte cambiano a ogni esecuzione: un LLM non risponde sempre allo stesso modo.

## Creare il modello

Il modello si crea una volta sola, all'inizio del file, e si usa in tutti i nodi:

```ts
import { ChatAnthropic } from "@langchain/anthropic";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
```

- Il nome del modello arriva dalla variabile `ANTHROPIC_MODEL`. Se non c'è, si usa `claude-sonnet-5-5`.
- La API key non compare nel codice: `ChatAnthropic` la legge da sola dalla variabile `ANTHROPIC_API_KEY`.
- Il controllo della API key avviene già nel costruttore. Per questo, senza API key, l'errore arriva prima ancora di costruire il grafo.

Crea l'istanza una volta e riusala. Non crearne una nuova dentro ogni nodo: è codice ripetuto, e ogni nodo potrebbe finire con una configurazione diversa.

## I messaggi

Un modello di chat riceve una lista di messaggi. In questo capitolo ne usiamo due tipi, da `@langchain/core/messages`:

- **`SystemMessage`**, il messaggio di sistema (system message): le istruzioni generali per il modello, cioè chi deve essere e come deve rispondere
- **`HumanMessage`**: la richiesta vera e propria, come la scriverebbe un utente

```ts
const messages = [
  new SystemMessage("You are a creative content writer. Generate catchy, engaging blog titles."),
  new HumanMessage(`Generate a catchy blog title about: ${state.topic}`),
];
```

Tenere separate le istruzioni e la richiesta rende il prompt più chiaro, sia per il modello sia per chi legge il codice. Nel [capitolo 9](../09-tecniche-di-prompting/) vedremo altre tecniche per scrivere i prompt.

## Chiamare un LLM in un nodo

Ogni nodo che chiama un LLM segue lo stesso schema:

1. legge dallo stato i dati che gli servono
2. costruisce i messaggi del prompt
3. chiama `llm.invoke(messages)`
4. estrae il testo della risposta
5. restituisce l'aggiornamento dello stato

```ts
async function generateTitle(state: State): Promise<Update> {
  const messages = [
    new SystemMessage("You are a creative content writer. ..."),
    new HumanMessage(`Generate a catchy blog title about: ${state.topic}`),
  ];

  const response = await llm.invoke(messages);
  const title = response.text.trim();

  return { title };
}
```

Due differenze rispetto ai nodi dei capitoli precedenti:

- **Il nodo è `async`.** `llm.invoke()` fa una richiesta di rete e restituisce una `Promise`, quindi il nodo usa `await` e restituisce `Promise<Update>`. LangGraph accetta nodi sincroni e asincroni allo stesso modo: aspetta che la `Promise` si risolva e poi unisce l'aggiornamento allo stato.
- **Il testo si legge con `response.text`.** La risposta è un messaggio, e il suo campo `content` può essere una stringa oppure un array di blocchi (per esempio blocchi di testo e richieste di tool, che vedremo nel [capitolo 5](../05-tool-calling-di-base/)). `response.text` unisce tutti i blocchi di testo in una sola stringa, qualunque sia la forma di `content`.

## Esempio 1: chiamate all'LLM in sequenza

Il primo esempio genera un post per un blog. Ogni nodo chiama l'LLM per un compito diverso:

```mermaid
graph LR
  START([START]) --> generate_title --> generate_content --> review_content --> END([END])
```

Il codice è in [01-blog-generator.ts](./esempi/01-blog-generator.ts).

### Lo stato

Lo stato tiene traccia sia dell'input sia di quello che produce ogni chiamata all'LLM:

```ts
const BlogState = Annotation.Root({
  topic: Annotation<string>,   // input
  title: Annotation<string>,   // prodotto da generate_title
  content: Annotation<string>, // prodotto da generate_content
  review: Annotation<string>,  // prodotto da review_content
});
```

### I nodi

- **`generate_title`** chiede all'LLM un titolo per l'argomento in `topic`.
- **`generate_content`** chiede all'LLM il testo del post. Nel prompt usa sia `topic` sia `title`, che è stato scritto dal nodo precedente.
- **`review_content`** chiede all'LLM, nei panni di un editor, un breve giudizio su titolo e testo.

Questo è il punto chiave: **lo stato collega le chiamate all'LLM**. Ogni nodo salva la risposta nello stato, e il nodo successivo la legge per costruire il suo prompt.

```text
generate_title    l'LLM genera il titolo                   → { topic, title }
generate_content  legge title, l'LLM scrive il testo       → { topic, title, content }
review_content    legge title e content, l'LLM li rivede   → { topic, title, content, review }
```

Il prompt di `generate_title` chiede di rispondere **solo con il titolo**, senza virgolette né spiegazioni. Senza questa istruzione, un LLM tende a proporre più titoli o ad aggiungere un commento, e nello stato finirebbe un testo che il nodo successivo non si aspetta.

Il grafo è lineare, come quello del [capitolo 2](../02-grafi-di-workflow-semplici/): sono cambiati solo i nodi.

## Esempio 2: routing guidato dall'LLM

Ora uniamo gli LLM agli archi condizionali. Il secondo esempio smista i ticket di assistenza:

1. l'LLM legge il ticket e lo classifica in una categoria
2. una funzione di routing legge la categoria e sceglie il nodo che risponde

```mermaid
graph LR
  START([START]) --> analyze_ticket
  analyze_ticket -.-> handle_technical --> END([END])
  analyze_ticket -.-> handle_billing --> END
  analyze_ticket -.-> handle_general --> END
```

Il codice è in [02-support-ticket-router.ts](./esempi/02-support-ticket-router.ts).

### Le categorie e lo stato

Le categorie valide stanno in un array, e il loro tipo si ricava dall'array:

```ts
const CATEGORIES = ["technical", "billing", "general"] as const;

type Category = (typeof CATEGORIES)[number]; // "technical" | "billing" | "general"
```

`as const` fa sì che TypeScript tratti l'array come una lista fissa di stringhe letterali, e non come un generico `string[]`. Così l'elenco delle categorie è scritto una volta sola: serve sia nel prompt sia nel tipo del campo `category` dello stato.

### Classificare il ticket

Il nodo `analyze_ticket` chiede all'LLM di rispondere **solo** con il nome della categoria:

```ts
new SystemMessage(
  "You are a support ticket classifier. " +
    `Classify tickets into exactly one category: ${CATEGORIES.join(", ")}. ` +
    "Respond with ONLY the category name, nothing else.",
),
```

### Controllare la risposta

Anche se il prompt è preciso, un LLM non risponde sempre nel formato richiesto. Al posto di `technical` potresti ricevere `Technical.`, `**billing**` oppure `Category: general`. Un confronto esatto con le stringhe valide fallirebbe in tutti questi casi.

Per questo la risposta passa da `parseCategory`, che la divide in parole minuscole e cerca tra queste i nomi delle categorie:

```ts
function parseCategory(answer: string): Category | undefined {
  const words: string[] = answer.toLowerCase().match(/[a-z]+/g) ?? [];
  const found = CATEGORIES.filter((category) => words.includes(category));

  return found.length === 1 ? found[0] : undefined;
}
```

- Riconosce la categoria anche con maiuscole, punteggiatura, Markdown o testo intorno.
- Confronta parole intere: `nontechnical` non diventa `technical`.
- Se non trova nessuna categoria, o ne trova più di una (per esempio `technical or billing`), restituisce `undefined`.

Nel nodo, `undefined` diventa la categoria di riserva, `general`, e il log mostra la risposta inattesa:

```ts
let category = parseCategory(answer);
if (category === undefined) {
  console.log(`[analyze_ticket] Unexpected answer: "${answer}", defaulting to general`);
  category = "general";
}
```

Così nello stato finisce sempre una delle tre categorie valide, e il grafo ha sempre una strada da prendere.

Leggere il testo libero di un LLM funziona, ma resta fragile. Nel [capitolo 10](../10-output-strutturato/) vedremo l'**output strutturato**: il modello risponde con dati che rispettano uno schema, e il parsing a mano non serve più.

### La funzione di routing

La funzione di routing non sa niente dell'LLM: legge la categoria dallo stato, come nel [capitolo 3](../03-archi-condizionali/).

```ts
function routeTicket(state: State): "handle_technical" | "handle_billing" | "handle_general" {
  switch (state.category) {
    case "technical":
      return "handle_technical";
    case "billing":
      return "handle_billing";
    case "general":
      return "handle_general";
  }
}
```

Lo `switch` non ha un ramo `default`: `category` è di tipo `Category`, e TypeScript sa che i tre casi li coprono tutti.

Lo schema è: **l'LLM decide, la funzione di routing legge la decisione, il grafo sceglie la strada**.

### I nodi che rispondono

`handle_technical`, `handle_billing` e `handle_general` chiamano a loro volta l'LLM, ognuno con un messaggio di sistema diverso: uno specialista tecnico, uno della fatturazione, un operatore generico. Ogni risposta inizia con un'etichetta, per esempio `[BILLING SUPPORT]`, così nell'output vedi subito quale nodo ha risposto.

L'esempio prova tre ticket: un'applicazione che si blocca durante l'upload, un addebito doppio e una domanda su come cambiare l'indirizzo email.

## Buone pratiche

1. **Riusa l'istanza del modello**: creala una volta, all'inizio del file.
2. **Separa istruzioni e richiesta**: le istruzioni nel `SystemMessage`, la richiesta nell'`HumanMessage`.
3. **Chiedi un formato preciso**: se il nodo successivo si aspetta un titolo o una categoria, dillo nel prompt.
4. **Non fidarti della risposta**: normalizzala, controllala e prevedi un valore di riserva.
5. **Scrivi dei log**: un `console.log` prima e dopo ogni chiamata ti dice quale nodo sta lavorando e cosa ha ricevuto.
6. **Progetta lo stato**: prevedi un campo per l'input e uno per ogni risultato prodotto dall'LLM.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Modello | Si crea una volta e si usa in tutti i nodi | `new ChatAnthropic({ model })` |
| Messaggi | Istruzioni per il modello e richiesta dell'utente | `new SystemMessage(...)`, `new HumanMessage(...)` |
| Chiamata | Asincrona: il nodo è `async` e usa `await` | `await llm.invoke(messages)` |
| Testo della risposta | Unisce i blocchi di testo, qualunque sia la forma di `content` | `response.text` |
| Chiamate in sequenza | Ogni nodo salva la risposta nello stato, il successivo la legge | `return { title }` |
| Routing guidato dall'LLM | L'LLM classifica, la funzione di routing legge la classificazione | `.addConditionalEdges("analyze_ticket", routeTicket, [...])` |
| Controllo della risposta | Normalizza il testo e usa un valore di riserva se non è valido | `parseCategory(answer)`, poi `"general"` |

## Prossimi passi

Finora abbiamo visto:

- **capitolo 1**: i concetti della GenAI
- **capitolo 2**: i workflow di base, con gli archi normali
- **capitolo 3**: le diramazioni, con gli archi condizionali
- **capitolo 4**: le chiamate a un LLM dai nodi di un grafo

Nei prossimi capitoli impareremo a:

- **capitolo 5**: creare dei tool, che estendono quello che un LLM può fare
- **capitolo 6**: far usare i tool all'LLM in automatico, dentro un grafo

Passo dopo passo, stiamo costruendo agenti AI capaci di ragionare, decidere e agire.

---

**Capitolo precedente**: [Capitolo 3 - Archi condizionali](../03-archi-condizionali/)
**Capitolo successivo**: [Capitolo 5 - Tool calling di base](../05-tool-calling-di-base/): impara a creare tool che estendono le capacità di un LLM.
