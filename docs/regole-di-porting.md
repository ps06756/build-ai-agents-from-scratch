# Regole per il porting di un capitolo

Queste regole descrivono come è stato portato ogni capitolo dalla versione originale (Python, in inglese) a questa edizione (TypeScript, in italiano). Valgono anche per chi aggiunge o modifica un capitolo. I capitoli 2 e 3 sono il modello di riferimento: leggili prima di iniziare.

- [Capitolo 2](../chapters/02-grafi-di-workflow-semplici/)
- [Capitolo 3](../chapters/03-archi-condizionali/)
- [Glossario e nomi delle cartelle](./glossario.md)

## 1. Perimetro

- Lavora **solo** nella cartella del tuo capitolo. Il README principale, il workflow di CI, `package.json`, `tsconfig.json` e il glossario si aggiornano a parte.
- La cartella del capitolo ha il nome indicato nel [glossario](./glossario.md).
- Non aggiungere dipendenze senza un buon motivo. Quelle disponibili sono `@langchain/langgraph`, `@langchain/core`, `@langchain/anthropic`, `zod`, `mathjs` e `typescript`.

## 2. Cosa si traduce e cosa no

- **In italiano**: il README del capitolo e tutto il testo didattico, compreso quello che nell'originale stava nelle celle Markdown dei notebook.
- **In inglese**: tutto il codice, cioè identificatori, nomi dei file `.ts`, commenti, prompt, descrizioni dei tool, schemi e stringhe stampate.
- I termini tecnici che in italiano di solito non si traducono restano in inglese. Segui il [glossario](./glossario.md); se ti serve un termine che non c'è, scegli tu e segnalalo nel resoconto.

## 3. Struttura della cartella

```
chapters/NN-nome-in-italiano/
  README.md
  esempi/
    01-primo-esempio.ts      ← nomi dei file in inglese, in kebab-case
    02-secondo-esempio.ts
    shared-module.ts         ← facoltativo: codice condiviso, senza numero
```

- Ogni file numerato è un esempio eseguibile da solo, con `npx tsx`.
- Un modulo condiviso (come `article-graph.ts` nel capitolo 2) esporta codice e non esegue niente quando viene importato.
- I notebook non esistono più: dividi il contenuto del notebook in pochi esempi coerenti, non uno per cella. Le celle che si limitano a stampare spiegazioni diventano testo nel README.
- Un capitolo solo concettuale, senza codice, ha solo il `README.md`.

## 4. Regole per il codice

- **Intestazione**: ogni file inizia con un commento JSDoc che spiega cosa mostra l'esempio, con lo schema del grafo se serve, e il comando per eseguirlo.
- **Stato**: `Annotation.Root({...})`, con i tipi ricavati da `typeof X.State` e `typeof X.Update`. Per i messaggi usa `MessagesAnnotation`, o il suo `spec` se servono altri campi.
- **Schemi**: Zod al posto di Pydantic, sia per gli input dei tool sia per l'output strutturato.
- **Tool**: `tool(fn, { name, description, schema })` da `@langchain/core/tools`.
- **Output strutturato**: `llm.withStructuredOutput(schema, { method: "jsonSchema" })`. Il metodo predefinito si basa su una chiamata a un tool forzata, che i modelli con ragionamento sempre attivo, come `claude-sonnet-5-5`, non supportano.
- **Riconoscere i messaggi**: `AIMessage.isInstance(...)`, `ToolMessage.isInstance(...)` e `BaseMessage.isInstance(...)`. Le funzioni `isAIMessage`, `isToolMessage` e `isBaseMessage` sono deprecate.
- **Modello**: crealo sempre così, così il modello si sceglie dal file `.env`:

  ```ts
  const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
  ```

- **Calcoli**: mai `eval` né `new Function`. Per valutare espressioni matematiche usa `evaluate` di `mathjs`, e scrivi nella descrizione del tool che le potenze si scrivono con `^`. Se l'espressione non è valida, restituisci l'errore come testo, così l'agente può riprovare.
- **Import locali**: con l'estensione `.ts`, per esempio `import { graph } from "./article-graph.ts";`.
- **Asincronia**: usa il top-level `await`, senza funzioni `main()`.
- **Tipi**: `strict` è attivo. Niente `any` e niente `@ts-ignore`; un cast `as` solo se è inevitabile, con un commento che spiega perché.
- **Visualizzazione dei grafi**: niente immagini. Usa `(await graph.getGraphAsync()).drawMermaid()` se serve stampare il grafo, e nel README disegna i grafi con un blocco ` ```mermaid `. Le frecce tratteggiate (`-.->`) indicano gli archi condizionali.
- **Nomi dei nodi**: in `snake_case`, come nell'originale. Le funzioni TypeScript sono in `camelCase`.
- **Stile**: segui quello dei capitoli 2 e 3; riduci le `console.log` decorative dell'originale a quelle che aiutano a capire cosa succede.
- **Modelli e API**: usa le API attuali delle versioni installate (vedi `package.json`). Se un'API dell'originale Python non ha un equivalente in LangGraph.js, scegli l'alternativa più idiomatica e spiegala nel README.

## 5. Verifica

- **Type-check**: `npm run typecheck` non deve dare errori.
- **Esecuzione**: esegui tutti gli esempi che non chiamano un modello e controlla che l'output sia quello atteso. Senza API key, gli esempi che chiamano Claude devono arrivare almeno fino all'errore `Anthropic API key not found`, che indica che il resto del codice si carica senza problemi. La CI controlla entrambe le cose. Se hai una API key, esegui anche gli esempi che chiamano Claude.
- **Affermazioni nel README**: ogni affermazione sul comportamento di TypeScript o di LangGraph.js deve essere verificata, con un piccolo esperimento in una cartella temporanea o leggendo il codice in `node_modules`. Se non riesci a verificarla, toglila o segnalala nel resoconto.

## 6. Il README del capitolo

Segui la struttura dei capitoli 2 e 3:

1. `# Capitolo N: Titolo` e un'introduzione breve
2. `## Cosa imparerai`
3. `## Eseguire gli esempi`: i comandi `npx tsx`, se serve una API key, e una tabella con file e contenuto. Per gli esempi che chiamano Claude, il comando è `npx tsx --env-file=.env chapters/...`, e il README dice di copiare `.env.example` in `.env` e inserire la propria API key.
4. Le sezioni del capitolo, con brevi estratti di codice dagli esempi (non il codice intero) e link ai file
5. `## Riepilogo`, preferibilmente con una tabella
6. `## Prossimi passi`
7. I link `**Capitolo precedente**` e `**Capitolo successivo**`

Regole per il testo:

- Dai del tu al lettore. Frasi brevi, un concetto per frase, niente toni promozionali.
- Il README sostituisce sia il README originale sia la prosa del notebook: deve bastare da solo, insieme agli esempi.
- Riscrivi le parti che spiegano costrutti Python (decoratori, `TypedDict`, Pydantic, `Literal`, docstring) con i loro equivalenti TypeScript. Non tradurre spiegazioni che non valgono più.
- Correggi gli errori dell'originale, per esempio numeri di capitolo sbagliati, e segnalali nel resoconto.
- I link agli altri capitoli usano i nuovi nomi delle cartelle del glossario, anche se quei capitoli non sono ancora stati portati.

## 7. Resoconto finale

Quando hai finito, riporta nella descrizione della pull request:

- i file creati e la cartella originale cancellata
- le differenze rispetto all'originale: esempi uniti, divisi, aggiunti o tolti, e perché
- le API Python che hai sostituito con un'alternativa diversa
- i termini nuovi che hai aggiunto alla terminologia
- le affermazioni che non sei riuscito a verificare
- gli errori dell'originale che hai corretto
- l'output del type-check e degli esempi che hai eseguito
