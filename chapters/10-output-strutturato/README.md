# Capitolo 10: Output strutturato

Di solito un LLM risponde con testo libero. In una conversazione va benissimo, ma diventa un problema quando il tuo codice deve elaborare la risposta, salvarla o usarla per prendere una decisione.

L'**output strutturato** risolve il problema: descrivi con uno schema i campi che vuoi e il loro tipo, e il modello restituisce un oggetto con esattamente quella forma. Niente parsing a mano: ottieni dati coerenti, validati e tipizzati.

## Cosa imparerai

Alla fine del capitolo saprai:

- perché l'output strutturato è indispensabile negli agenti che vanno in produzione
- definire uno schema con Zod e ricavarne il tipo TypeScript con `z.infer`
- usare `withStructuredOutput()` per ottenere oggetti tipizzati dal modello
- gestire stringhe, numeri, booleani, campi facoltativi, scelte vincolate, array e oggetti annidati
- validare i dati con `parse` e `safeParse`
- usare l'output strutturato nei nodi di un grafo e negli archi condizionali
- gestire le risposte che non rispettano lo schema

## Eseguire gli esempi

Quasi tutti gli esempi chiamano Claude, quindi serve una API key. Dalla cartella principale del repository, dopo aver eseguito `npm install`, copia `.env.example` in `.env` e inserisci la tua API key. Poi:

```bash
npx tsx --env-file=.env chapters/10-output-strutturato/esempi/01-text-vs-structured.ts
npx tsx --env-file=.env chapters/10-output-strutturato/esempi/02-schema-types.ts
npx tsx chapters/10-output-strutturato/esempi/03-zod-validation.ts
npx tsx --env-file=.env chapters/10-output-strutturato/esempi/04-profile-pipeline.ts
npx tsx --env-file=.env chapters/10-output-strutturato/esempi/05-sales-analysis.ts
npx tsx --env-file=.env chapters/10-output-strutturato/esempi/06-email-router.ts
npx tsx --env-file=.env chapters/10-output-strutturato/esempi/07-error-handling.ts
```

L'esempio 3 non chiama nessun modello e funziona anche senza API key.

| File | Contenuto |
|---|---|
| [01-text-vs-structured.ts](./esempi/01-text-vs-structured.ts) | La stessa estrazione fatta due volte: con il testo libero e con l'output strutturato |
| [02-schema-types.ts](./esempi/02-schema-types.ts) | Tipi di base, campi facoltativi, `z.enum()`, array e oggetti annidati |
| [03-zod-validation.ts](./esempi/03-zod-validation.ts) | Valida dati corretti e sbagliati con `safeParse` e `parse`, senza modello |
| [04-profile-pipeline.ts](./esempi/04-profile-pipeline.ts) | Un grafo che estrae un profilo utente e lo arricchisce con dei consigli |
| [05-sales-analysis.ts](./esempi/05-sales-analysis.ts) | Un grafo che trasforma un report di vendita in numeri e poi in un'analisi |
| [06-email-router.ts](./esempi/06-email-router.ts) | Classifica le email e le smista con un arco condizionale |
| [07-error-handling.ts](./esempi/07-error-handling.ts) | Gestisce le risposte che non rispettano lo schema |

## Il problema: il testo libero

Chiedi a un LLM di estrarre nome, email ed età da una frase. La risposta è una stringa, e il suo formato può cambiare da una chiamata all'altra:

```text
The name is John Doe, the email is john@example.com and he is 28.
Name: John Doe\nEmail: john@example.com\nAge: 28
{"name": "John Doe", "email": "john@example.com", "age": 28}
```

Anche quando sembra JSON, resta testo. I problemi sono tanti:

1. **Formato incoerente**: non c'è nessuna garanzia sulla struttura della risposta.
2. **Parsing a mano**: devi scrivere codice che cerca `"Name:"` nel testo, e che si rompe appena il formato cambia.
3. **Niente tipi**: l'età è la stringa `"28"`, non il numero `28`; un prezzo arriva come `"$19.99"`.
4. **Campi mancanti**: il modello può dimenticare un campo, o scriverne il nome in modo diverso.
5. **Niente validazione**: un'età negativa o un'email senza `@` passano senza che nessuno se ne accorga.
6. **Scomodo da usare**: non puoi scrivere `user.age >= 18` su una stringa.

La prima parte di [01-text-vs-structured.ts](./esempi/01-text-vs-structured.ts) mostra proprio questo: chiede il JSON nel prompt e stampa una risposta di tipo `string`.

## La soluzione: uno schema Zod

Nell'originale Python lo schema è un modello Pydantic. In TypeScript usiamo **Zod**, una libreria che descrive la forma dei dati e li valida:

```ts
import { z } from "zod";

const UserInfo = z
  .object({
    name: z.string().describe("The person's full name"),
    email: z.string().describe("The person's email address"),
    age: z.number().int().describe("The person's age in years"),
  })
  .describe("Extract user information from text.");

type UserInfo = z.infer<typeof UserInfo>;
// { name: string; email: string; age: number }
```

`z.infer` ricava il tipo TypeScript dallo schema, così non devi scriverlo due volte. Una costante e un tipo possono avere lo stesso nome: TypeScript capisce dal contesto quale dei due stai usando.

Poi passi lo schema a `withStructuredOutput()`:

```ts
const structuredLlm = llm.withStructuredOutput(UserInfo, { method: "jsonSchema" });

const user = await structuredLlm.invoke([new HumanMessage(text)]);
console.log(user.age >= 18); // user ha tipo UserInfo: age è un numero
```

Il risultato non è un messaggio ma un oggetto, già validato con lo schema. Ecco cosa ottieni:

- **una struttura garantita**: sempre gli stessi campi
- **niente parsing**: l'oggetto è pronto da usare
- **i tipi giusti**: numeri, booleani, stringhe, array
- **la validazione**: i dati che non rispettano lo schema non arrivano al tuo codice
- **il supporto dell'editor**: TypeScript conosce ogni campo e segnala gli errori di battitura

### Perché `method: "jsonSchema"`

`withStructuredOutput()` di `ChatAnthropic` ha due modalità:

- **`"functionCalling"`** (quella predefinita): trasforma lo schema in un tool e obbliga il modello a chiamarlo.
- **`"jsonSchema"`**: usa l'output strutturato nativo dell'API di Anthropic, che vincola la risposta allo schema.

Con i modelli che ragionano sempre prima di rispondere (il _thinking_), come `claude-sonnet-5-5` del file `.env.example`, l'API non permette di obbligare il modello a chiamare un tool. In quel caso, con `"functionCalling"` LangChain stampa un avviso e lancia un errore se il modello risponde senza chiamare il tool. Per questo tutti gli esempi usano `"jsonSchema"`.

## Definire gli schemi con Zod

Gli esempi di questa sezione sono in [02-schema-types.ts](./esempi/02-schema-types.ts).

### Tipi di base

| Python | Zod | Tipo TypeScript |
|---|---|---|
| `str` | `z.string()` | `string` |
| `float` | `z.number()` | `number` |
| `int` | `z.number().int()` | `number` |
| `bool` | `z.boolean()` | `boolean` |
| `List[T]` | `z.array(T)` | `T[]` |
| `Optional[T] = None` | `T.optional()` | `T \| undefined` |
| `Literal["a", "b"]` | `z.enum(["a", "b"])` | `"a" \| "b"` |
| un modello annidato | uno `z.object()` dentro un altro | un oggetto annidato |

```ts
const Product = z
  .object({
    name: z.string().describe("Product name"),
    price: z.number().describe("Price in USD"),
    inStock: z.boolean().describe("Whether the product is in stock"),
    quantity: z.number().int().describe("Number of items available"),
  })
  .describe("Information about a product.");
```

Da _"MacBook Pro laptop available for $1,299.99"_ il modello ricava `price: 1299.99`, un numero, senza il simbolo del dollaro e senza la virgola.

### Le descrizioni dei campi

`.describe()` è l'equivalente di `Field(description=...)` di Pydantic. Il testo finisce nello schema che il modello riceve e lo aiuta a capire cosa mettere in ogni campo. Lo stesso vale per la descrizione dell'oggetto intero, che sostituisce la docstring della classe Pydantic.

Più le descrizioni sono chiare, migliore è l'estrazione.

### Campi facoltativi e valori predefiniti

Un campo con `.optional()` può mancare. Il suo tipo diventa `string | undefined`, e TypeScript ti obbliga a gestire entrambi i casi:

```ts
const Contact = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string().optional().describe("Phone number, if mentioned"),
});

console.log(contact.phone ?? "not provided");
```

Con _"Mike Smith, email: mike@email.com"_ il modello può lasciare fuori `phone`.

Un campo con `.default("email")` riceve quel valore quando manca nei dati da validare. Attenzione, però: nello schema JSON che il modello riceve, un campo con un valore predefinito risulta obbligatorio, quindi il modello lo compila sempre. Il valore predefinito serve soprattutto per i dati che arrivano da altre fonti. Lo vedi all'opera in [03-zod-validation.ts](./esempi/03-zod-validation.ts).

### Scelte vincolate con `z.enum()`

`z.enum()` sostituisce `Literal` di Python: il modello deve scegliere uno dei valori elencati.

```ts
const TicketClassification = z.object({
  category: z.enum(["technical", "billing", "general"]).describe("The category of the support ticket"),
  priority: z.enum(["low", "medium", "high", "urgent"]).describe("Priority level of the ticket"),
  summary: z.string().describe("Brief summary of the issue"),
});
```

Il tipo di `category` è l'unione `"technical" | "billing" | "general"`, la stessa unione di tipi letterali che abbiamo usato nel [capitolo 3](../03-archi-condizionali/) per le funzioni di routing.

### Array e oggetti annidati

Uno schema può contenere altri schemi:

```ts
const Task = z.object({
  title: z.string(),
  completed: z.boolean(),
});

const TodoList = z.object({
  tasks: z.array(Task).describe("List of tasks mentioned"),
  owner: z.string().describe("Person responsible for these tasks"),
});
```

Da un elenco di attività scritto a mano, il modello restituisce un oggetto come questo:

```ts
{
  owner: "John",
  tasks: [
    { title: "Finish the report", completed: true },
    { title: "Call the client", completed: false },
    // ...
  ],
}
```

## Validare i dati con Zod

`withStructuredOutput()` controlla la risposta del modello con lo schema. Puoi fare lo stesso controllo a mano, su qualsiasi dato: [03-zod-validation.ts](./esempi/03-zod-validation.ts) lo fa senza chiamare nessun modello.

Lo schema dell'esempio aggiunge dei vincoli, come `Field(ge=0, le=150)` in Pydantic:

```ts
const StrictUserInfo = z.object({
  name: z.string().min(2).max(50),
  age: z.number().int().min(0).max(150),
  email: z.email(),
});
```

Zod offre due metodi:

- **`safeParse`** non lancia mai eccezioni. Restituisce `{ success: true, data }` oppure `{ success: false, error }`, e `error.issues` elenca ogni campo sbagliato con il motivo.
- **`parse`** restituisce i dati validati, oppure lancia uno `ZodError`. `z.prettifyError(error)` lo trasforma in un testo leggibile.

```ts
const result = StrictUserInfo.safeParse(JSON.parse(json));

if (result.success) {
  const user: StrictUserInfo = result.data;
} else {
  for (const issue of result.error.issues) {
    console.log(`Error in "${issue.path.join(".")}": ${issue.message}`);
  }
}
```

Con `{"name": "Z", "age": 200, "email": "not-an-email"}` l'output segnala tre errori:

```text
Error in "name": Too small: expected string to have >=2 characters
Error in "age": Too big: expected number to be <=150
Error in "email": Invalid email address
```

Anche `{"age": "25"}` viene rifiutato: `"25"` è una stringa, non un numero.

L'ultima parte dell'esempio stampa lo schema in formato JSON Schema, con `z.toJSONSchema()`. È questo il formato in cui LangChain lo invia al modello: le descrizioni diventano campi `description`, `z.enum()` diventa `enum`, e in `required` compaiono tutti i campi tranne quelli con `.optional()`.

Con `method: "jsonSchema"`, i vincoli che l'API di Anthropic non applica (come `minimum` e `maximum`) vengono spostati da LangChain nella descrizione del campo. Il modello li legge come istruzioni, e Zod li controlla quando arriva la risposta.

## Output strutturato in LangGraph

L'output strutturato dà il meglio di sé nei grafi: ogni nodo salva nello stato oggetti tipizzati, e i nodi successivi leggono campi invece di interpretare testo.

Per lo stato usiamo i tipi ricavati dagli schemi:

```ts
type UserProfile = z.infer<typeof UserProfile>;

const ProfileState = Annotation.Root({
  rawText: Annotation<string>,
  profile: Annotation<UserProfile>,
  enrichment: Annotation<ProfileEnrichment>,
  status: Annotation<string>,
});
```

Conviene creare il modello strutturato una volta sola, fuori dai nodi, e riusarlo a ogni chiamata.

### Esempio 1: estrarre e arricchire un profilo

```mermaid
graph LR
  START([START]) --> extract --> enrich --> END([END])
```

In [04-profile-pipeline.ts](./esempi/04-profile-pipeline.ts):

- **`extract`** estrae un `UserProfile` (nome, età, interessi e una città facoltativa) da una frase di presentazione. Insieme al testo invia un messaggio di sistema (system message) con le istruzioni.
- **`enrich`** costruisce il prompt a partire dai campi del profilo e chiede un `ProfileEnrichment`: se il profilo è completo, quali campi mancano e quali gruppi consigliare.

```ts
const profile = await profileExtractor.invoke([
  new SystemMessage("Extract user profile information from the given text."),
  new HumanMessage(state.rawText),
]);

return { profile, status: "profile_extracted" };
```

È il pattern **Extract-Transform-Load**: estrai dati strutturati dal testo, li elabori, e a quel punto puoi salvarli in un database.

### Esempio 2: analisi in più passi

```mermaid
graph LR
  START([START]) --> extract --> analyze --> END([END])
```

In [05-sales-analysis.ts](./esempi/05-sales-analysis.ts) il nodo `extract` trasforma un report di vendita in un oggetto `SalesData` con fatturato e unità vendute. Sono numeri, quindi il prezzo medio si calcola direttamente nel codice:

```ts
const avgPricePerUnit = salesData.revenue / salesData.unitsSold;
```

Il nodo `analyze` riceve questi numeri e chiede al modello un `SalesAnalysis`: una valutazione con `z.enum(["excellent", "good", "average", "poor"])`, alcune osservazioni e alcuni consigli.

Nell'originale era il modello a calcolare il prezzo medio. Qui lo calcola il codice: un LLM può sbagliare un'operazione, una divisione no.

### Esempio 3: routing in base all'output strutturato

```mermaid
graph LR
  START([START]) --> classify
  classify -.-> urgent --> END([END])
  classify -.-> important --> END
  classify -.-> spam --> END
  classify -.-> routine --> END
```

In [06-email-router.ts](./esempi/06-email-router.ts) il nodo `classify` chiede al modello un `EmailClassification`:

```ts
const EmailClassification = z.object({
  category: z.enum(["urgent", "important", "spam", "routine"]).describe("Email category"),
  confidence: z.number().describe("Confidence score from 0 to 1"),
  actionRequired: z.boolean().describe("Whether action is required"),
});
```

La funzione di routing legge `category` e la restituisce. Il suo tipo di ritorno viene direttamente dallo schema:

```ts
function routeEmail(state: State): EmailClassification["category"] {
  return state.classification.category;
}

// ...
.addConditionalEdges("classify", routeEmail, ["urgent", "important", "spam", "routine"])
```

Ogni categoria è anche il nome di un nodo, quindi la path map è un semplice elenco. Confronta questa funzione con un `if (text.includes("urgent"))` sulla risposta testuale di un modello: se il modello scrivesse _"very important"_, il controllo fallirebbe. Qui invece il valore può essere solo una delle quattro categorie, e Zod lo ha già verificato.

Se aggiungi una categoria allo schema, ricordati di aggiungere anche il nodo e la voce nella path map: TypeScript non controlla che l'elenco sia completo.

È il pattern **Classify-Route**: classifica con l'output strutturato, poi scegli la strada in base ai campi.

## Gestire gli errori

L'output strutturato riduce gli errori, ma non li elimina. Con `"jsonSchema"` la struttura è vincolata, ma i vincoli come `.max(150)` sono solo istruzioni nella descrizione: se il modello li ignora, la validazione di Zod fallisce e `withStructuredOutput()` lancia una `OutputParserException`.

[07-error-handling.ts](./esempi/07-error-handling.ts) mostra due modi di gestirla. Il primo è catturare l'eccezione e restituire un risultato che il chiamante deve controllare:

```ts
type ExtractionResult = { success: true; data: StrictUserInfo } | { success: false; error: string };

try {
  const data = await extractor.invoke([new HumanMessage(text)]);
  return { success: true, data };
} catch (error) {
  if (error instanceof OutputParserException) {
    return { success: false, error: `Invalid output: ${error.message}` };
  }
  return { success: false, error: `Unexpected error: ${String(error)}` };
}
```

Il messaggio dell'eccezione contiene la risposta del modello e l'elenco degli errori di Zod.

Il secondo modo è l'opzione `includeRaw: true`. Il risultato diventa `{ raw, parsed }`: `raw` è il messaggio originale del modello e `parsed` l'oggetto validato. Se la validazione fallisce non viene lanciata nessuna eccezione, e `parsed` vale `null`:

```ts
const extractorWithRaw = llm.withStructuredOutput(StrictUserInfo, {
  method: "jsonSchema",
  includeRaw: true,
});

const { raw, parsed } = await extractorWithRaw.invoke([new HumanMessage(text)]);
const user: StrictUserInfo | null = parsed;
```

Il tipo dichiarato da LangChain per `parsed` non comprende `null`, per questo l'esempio lo assegna a una variabile di tipo `StrictUserInfo | null` prima di controllarlo.

L'ultimo caso di test chiede di estrarre un'età di 969 anni, fuori dal limite di 150. Se il modello la copia così com'è, vedrai l'errore; se la corregge da solo, vedrai un risultato valido.

## Pattern comuni

| Pattern | Flusso | Esempio |
|---|---|---|
| Extract-Transform-Load | Testo → dati strutturati → elaborazione → database | [04-profile-pipeline.ts](./esempi/04-profile-pipeline.ts) |
| Classify-Route | Input → classificazione strutturata → nodo scelto in base ai campi | [06-email-router.ts](./esempi/06-email-router.ts) |
| Analisi in più passi | Dati grezzi → fatti strutturati → analisi strutturata | [05-sales-analysis.ts](./esempi/05-sales-analysis.ts) |
| Compilazione di un modulo | Messaggio → campi estratti → validazione → richiesta dei campi mancanti | [03-zod-validation.ts](./esempi/03-zod-validation.ts) mostra la validazione |

## Buone pratiche

1. **Descrivi ogni campo** con `.describe()`: il modello vede solo lo schema e le descrizioni.
2. **Usa il tipo giusto**: `z.number()` per età e prezzi, `z.boolean()` per i sì e no, non `z.string()` per tutto.
3. **Rendi facoltativo ciò che può mancare**, con `.optional()`: così il modello non è costretto a inventare un valore.
4. **Usa `z.enum()` per le scelte fisse**, invece di una stringa libera.
5. **Aggiungi i vincoli** (`.min()`, `.max()`, `z.email()`): Zod li controlla anche quando il modello li ignora.
6. **Gestisci gli errori di validazione**, con `try`/`catch` o con `includeRaw`.
7. **Fai i calcoli nel codice**: chiedi al modello i dati, non l'aritmetica.

## Quando usare l'output strutturato

Usalo quando:

- estrai dati dal testo (nomi, date, prezzi…)
- classifichi contenuti (categorie, sentiment, priorità)
- scegli la strada di un grafo in base all'analisi di un LLM
- devi passare i dati a un database o a un'API
- costruisci workflow in più passi che si scambiano dati tipizzati

Il testo libero va benissimo quando:

- conversi con un utente
- generi contenuti creativi
- scrivi spiegazioni e riassunti destinati a una persona

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Schema | Descrive i campi e i loro tipi | `z.object({ ... })` |
| Tipo TypeScript | Ricavato dallo schema, senza riscriverlo | `type T = z.infer<typeof Schema>` |
| Descrizioni | Spiegano al modello cosa mettere in ogni campo | `.describe("...")` |
| Campo facoltativo | Può mancare; il tipo include `undefined` | `.optional()` |
| Scelte vincolate | Il valore deve essere uno di quelli elencati | `z.enum(["a", "b"])` |
| Array e oggetti annidati | Strutture complesse | `z.array(Task)` |
| Output strutturato | Il modello restituisce un oggetto validato | `llm.withStructuredOutput(Schema, { method: "jsonSchema" })` |
| Validazione | Controlla i dati senza modello | `Schema.safeParse(data)`, `Schema.parse(data)` |
| Errori | La risposta non rispetta lo schema | `OutputParserException`, `includeRaw: true` |

## Prossimi passi

Ora hai tutti gli strumenti di base per costruire agenti affidabili:

- **capitoli 2 e 3**: grafi, stato e archi condizionali
- **capitoli 4-8**: LLM nei nodi, tool e routing
- **capitolo 9**: tecniche di prompting
- **capitolo 10**: dati strutturati e tipizzati

Nel prossimo capitolo li mettiamo insieme e vediamo i **pattern agentici**, le architetture ricorrenti con cui si costruiscono gli agenti. Molte si basano proprio sull'output strutturato: per esempio, nel capitolo 13 un agente Plan-and-Execute (pianifica ed esegui) genera il suo piano come un oggetto tipizzato.

---

**Capitolo precedente**: [Capitolo 9 - Tecniche di prompting](../09-tecniche-di-prompting/)
**Capitolo successivo**: [Capitolo 11 - Pattern agentici](../11-pattern-agentici/): scopri le architetture con cui si costruiscono gli agenti.
