# Capitolo 9: Tecniche di prompting

Nei capitoli precedenti abbiamo chiamato un LLM dai nodi di un grafo. La qualità di quelle risposte dipende molto dal **prompt**: da come descrivi il compito, da quali esempi mostri e da come organizzi i messaggi.

In questo capitolo mettiamo da parte i grafi e ci concentriamo sul prompt. Le tecniche che vedrai si usano poi in ogni nodo che chiama un modello.

## Cosa imparerai

Alla fine del capitolo saprai:

- scegliere tra un prompt zero-shot e uno few-shot
- organizzare una conversazione con messaggi di sistema, messaggi utente e risposte del modello
- chiedere al modello di ragionare con cura e di restituire una risposta breve, con un risultato che puoi verificare
- creare prompt riutilizzabili con `PromptTemplate`, `ChatPromptTemplate` e `MessagesPlaceholder`
- combinare queste tecniche in un unico template

## Eseguire gli esempi

Quasi tutti gli esempi di questo capitolo chiamano Claude, quindi serve una API key di Anthropic.

1. Dalla cartella principale del repository, esegui `npm install`.
2. Copia `.env.example` in `.env`:

   ```bash
   cp .env.example .env
   ```

3. Apri `.env` e inserisci la tua API key in `ANTHROPIC_API_KEY`. Con `ANTHROPIC_MODEL` puoi scegliere un altro modello. Non fare mai il commit del file `.env`.

Poi esegui gli esempi, sempre dalla cartella principale:

```bash
npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/01-zero-shot-vs-few-shot.ts
npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/02-system-messages.ts
npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/03-reasoning-prompts.ts
npx tsx chapters/09-tecniche-di-prompting/esempi/04-format-templates.ts
npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/05-templates-with-llm.ts
npx tsx --env-file=.env chapters/09-tecniche-di-prompting/esempi/06-combined-techniques.ts
```

L'esempio 4 non chiama nessun modello: si limita a formattare i template, quindi funziona anche senza API key. Gli altri, se la API key manca, si fermano subito con l'errore `Anthropic API key not found`.

| File | Contenuto |
|---|---|
| [01-zero-shot-vs-few-shot.ts](./esempi/01-zero-shot-vs-few-shot.ts) | Lo stesso compito di sentiment analysis, prima senza esempi e poi con tre esempi |
| [02-system-messages.ts](./esempi/02-system-messages.ts) | Due messaggi di sistema diversi (assistenza clienti, esperto di TypeScript) e una conversazione su più turni |
| [03-reasoning-prompts.ts](./esempi/03-reasoning-prompts.ts) | Problemi di aritmetica e una decisione, con risposte brevi e verificabili |
| [prompts.ts](./esempi/prompts.ts) | I template riutilizzabili. Gli esempi 4, 5 e 6 lo importano |
| [04-format-templates.ts](./esempi/04-format-templates.ts) | Formatta ogni template e stampa il risultato, senza chiamare il modello |
| [05-templates-with-llm.ts](./esempi/05-templates-with-llm.ts) | Usa i template con il modello: sentiment, revisione del codice, email, conversazione |
| [06-combined-techniques.ts](./esempi/06-combined-techniques.ts) | Un tutor di matematica che combina tutte le tecniche del capitolo |

Le risposte cambiano a ogni esecuzione: un LLM non risponde sempre allo stesso modo.

Tutti i prompt, gli esempi e i template sono in inglese, come il resto del codice. Anche gli estratti in questo README li riportano in inglese.

## Il modello e le risposte

Ogni esempio crea il modello allo stesso modo, così puoi sceglierlo dal file `.env`:

```ts
const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
```

`llm.invoke()` accetta una stringa o una lista di messaggi. Una stringa equivale a un solo messaggio utente. La risposta è un messaggio del modello (`AIMessage`): il suo testo si legge con `response.text`.

## Tecnica 1: zero-shot e few-shot

### Zero-shot

Un prompt **zero-shot** descrive il compito senza dare esempi. Il modello si affida solo a quello che ha imparato durante l'addestramento.

```ts
const zeroShotPrompt = `Classify the sentiment of the following text as positive, negative, or neutral.

Text: "The service was okay, nothing special but not terrible either."

Sentiment:`;

const zeroShotResponse = await llm.invoke(zeroShotPrompt);
```

Usalo per:

- compiti semplici e chiari
- compiti comuni, che il modello conosce bene
- i casi in cui il comportamento predefinito del modello ti va bene

### Few-shot

Un prompt **few-shot** mostra prima alcuni esempi già risolti, di solito da 2 a 5. Dagli esempi il modello capisce quali etichette usare e in che formato rispondere.

```text
Examples:

Text: "I absolutely loved this product! Best purchase ever!"
Sentiment: positive

Text: "This was a complete waste of money. Very disappointed."
Sentiment: negative

Text: "It works as expected. Does the job."
Sentiment: neutral

Now classify this:

Text: "The service was okay, nothing special but not terrible either."
Sentiment:
```

Usalo per:

- compiti complessi o ambigui
- un formato di output preciso
- compiti che richiedono conoscenze di un dominio specifico
- i casi in cui lo zero-shot dà risultati poco coerenti

[01-zero-shot-vs-few-shot.ts](./esempi/01-zero-shot-vs-few-shot.ts) invia entrambi i prompt. Confronta le due risposte: con il few-shot il modello ha davanti il formato esatto che ti aspetti, una sola etichetta dopo `Sentiment:`, e tende a seguirlo.

### Le differenze

| Aspetto | Zero-shot | Few-shot |
|---|---|---|
| Esempi | Nessuno | Da 2 a 5 |
| Lunghezza del prompt | Più corto | Più lungo |
| Coerenza delle risposte | Variabile | Maggiore |
| Costo | Più basso | Più alto, perché il prompt ha più token |
| Preparazione | Minima | Devi scrivere esempi buoni |

Parti sempre dallo zero-shot. Aggiungi esempi solo se le risposte non sono abbastanza coerenti.

## Tecnica 2: messaggi di sistema e messaggi utente

Con un modello di chat, il prompt è una lista di messaggi. Ogni messaggio ha un ruolo:

| Classe | Ruolo | A cosa serve |
|---|---|---|
| `SystemMessage` | `system` | Il messaggio di sistema (system message): ruolo, regole e formato delle risposte |
| `HumanMessage` | `human` | La richiesta dell'utente |
| `AIMessage` | `ai` | Una risposta precedente del modello, in una conversazione su più turni |

Le tre classi si importano da `@langchain/core/messages`.

### Il messaggio di sistema

Il messaggio di sistema stabilisce chi è il modello e come deve comportarsi, per tutta la conversazione. In [02-system-messages.ts](./esempi/02-system-messages.ts) il modello fa l'assistente clienti di un negozio online:

```ts
const supportResponse = await llm.invoke([
  new SystemMessage(`You are a helpful customer support agent for an e-commerce company.

Guidelines:
- Always be polite and empathetic
- If you don't know something, admit it and offer to escalate
- Keep responses concise (2-3 sentences)
- Always end by asking if there's anything else you can help with`),
  new HumanMessage("My package hasn't arrived yet. It's been 5 days!"),
]);
```

Lo stesso file chiede poi come leggere un file CSV in Node.js, con un messaggio di sistema da esperto di TypeScript che deve dare esempi di codice e segnalare gli errori più comuni. Cambiando solo il messaggio di sistema, cambiano tono, lunghezza e contenuto delle risposte.

Alcuni casi d'uso tipici:

- un agente di assistenza clienti, con un tono e delle regole precise
- un esperto tecnico, con conoscenze di un dominio
- un moderatore di contenuti, con dei criteri da applicare

### Conversazioni su più turni

Il modello non ricorda le chiamate precedenti. Per continuare una conversazione devi inviare ogni volta tutta la cronologia, comprese le sue risposte:

```ts
const conversation: BaseMessage[] = [
  new SystemMessage("You are a helpful math tutor. Explain concepts clearly with examples."),
  new HumanMessage("What is a prime number?"),
];

const firstAnswer = await llm.invoke(conversation);

conversation.push(firstAnswer);
conversation.push(new HumanMessage("Is 1 a prime number?"));

const secondAnswer = await llm.invoke(conversation);
```

`firstAnswer` è già un `AIMessage`, quindi puoi aggiungerlo così com'è alla cronologia. `BaseMessage` è il tipo comune a tutti i messaggi.

### Buone pratiche per i messaggi di sistema

1. **Sii specifico**: descrivi con chiarezza il ruolo e il comportamento.
2. **Fissa dei vincoli**: di' cosa includere e cosa evitare.
3. **Definisci il formato**: spiega come deve essere strutturata la risposta.
4. **Resta conciso**: un messaggio di sistema deve essere chiaro, non lunghissimo.

## Tecnica 3: prompt orientati al ragionamento

Alcuni compiti richiedono più passaggi: un problema di aritmetica, un ragionamento logico, una decisione con vincoli in conflitto. Con questi compiti una risposta immediata sbaglia più spesso.

La tecnica classica si chiama **chain-of-thought** (catena di ragionamento): si aggiunge al prompt una frase come _"Let's think step by step"_ e il modello scrive tutto il ragionamento prima della risposta.

In un'applicazione, però, il testo del ragionamento non è il risultato che ti serve. È lungo, e non è una traccia affidabile di come il modello è arrivato alla risposta: non usarlo per fare debug. Conviene chiedere al modello di **lavorare con cura** e di restituire:

- una **risposta breve**, adatta a chi la legge
- un **risultato verificabile**: i calcoli, un test, una citazione, le chiamate ai tool

Puoi controllare questi elementi con il codice o a mano, senza fidarti del ragionamento.

### Risposta diretta e risposta verificabile

[03-reasoning-prompts.ts](./esempi/03-reasoning-prompts.ts) pone lo stesso problema in due modi. Il primo chiede solo la risposta:

```text
A store has 15 apples. They sell 4 apples in the morning and 3 apples in the afternoon.
Then they receive a delivery of 12 apples. How many apples do they have now?

Answer:
```

Il secondo chiede di lavorare con cura e di restituire i calcoli, un'operazione per riga:

```text
Work through the problem carefully before answering.
Reply with:
- the final answer on the first line
- then the arithmetic that checks it, one operation per line
```

Ogni riga dei calcoli si controlla in un attimo. L'esempio calcola anche la risposta attesa nel codice, così puoi confrontarla con quella del modello:

```ts
const expectedApples = 15 - 4 - 3 + 12;
```

### Few-shot per fissare il formato

Puoi combinare questa tecnica con il few-shot: un esempio risolto mostra il formato dei passaggi.

```text
Problem: A bakery made 24 cookies. They sold 8 cookies and baked 10 more. How many do they have?

Solution:
Step 1: Start with 24 cookies
Step 2: After selling 8: 24 - 8 = 16 cookies
Step 3: After baking 10 more: 16 + 10 = 26 cookies
Answer: 26 cookies
```

Il modello risolve il problema successivo (una biblioteca con 45 libri) con lo stesso formato. Le risposte hanno sempre la stessa struttura, quindi sono più facili da controllare.

### Decisioni con una motivazione breve

Non tutti i compiti hanno un risultato da calcolare. L'ultimo esempio chiede cosa deve consigliare un project manager quando il team di sviluppo chiede 3 settimane, il marketing ne vuole 2 e il CEO vuole un prodotto perfetto. Il prompt chiede di valutare con cura i vincoli, ma di rispondere in poche righe:

```text
Weigh the constraints and the trade-offs carefully before you answer.
Then give your recommendation in one sentence, followed by at most three bullet points
that justify it. Do not include your intermediate notes.
```

Chi legge riceve una raccomandazione e i motivi principali, non pagine di appunti.

### Quando usarli

- problemi matematici
- ragionamenti logici
- decisioni in più passaggi
- analisi del codice e debug, verificando le conclusioni con dei test

## Tecnica 4: prompt template

Un **prompt template** è un prompt con dei segnaposto, da riempire ogni volta con valori diversi. I vantaggi:

- **riuso**: lo scrivi una volta e lo usi molte volte
- **coerenza**: compiti simili usano la stessa struttura
- **manutenzione**: lo modifichi in un solo punto
- **variabili esplicite**: sai sempre quali valori servono

Tutti i template del capitolo sono in [prompts.ts](./esempi/prompts.ts). [04-format-templates.ts](./esempi/04-format-templates.ts) li formatta e stampa il risultato. Formattare un template non chiama il modello, quindi questo esempio funziona anche senza API key. Le classi si importano da `@langchain/core/prompts`.

### PromptTemplate

`PromptTemplate` produce una semplice stringa. Le variabili vanno tra parentesi graffe:

```ts
export const sentimentTemplate = PromptTemplate.fromTemplate(
  `Analyze the sentiment of the following text and classify it as positive, negative, or neutral.

Text: {text}

Sentiment:`,
);

const sentimentPrompt = await sentimentTemplate.format({ text: "This product is amazing! I love it!" });
```

`format()` restituisce una `Promise`, quindi va usato con `await`. Il risultato:

```text
Analyze the sentiment of the following text and classify it as positive, negative, or neutral.

Text: This product is amazing! I love it!

Sentiment:
```

`fromTemplate` ricava i nomi delle variabili dalla stringa, sia durante l'esecuzione (`sentimentTemplate.inputVariables` vale `["text"]`) sia per TypeScript. Se scrivi `format({ txt: "..." })`, il type-check segnala che manca la proprietà `text`.

Se il prompt deve contenere delle parentesi graffe vere, per esempio un esempio di JSON, raddoppiale: `{{"label": "positive"}}` diventa `{"label": "positive"}`.

### ChatPromptTemplate

`ChatPromptTemplate` produce una lista di messaggi. Ogni messaggio è una coppia `[ruolo, testo]`, con i suoi segnaposto:

```ts
export const roleTemplate = ChatPromptTemplate.fromMessages([
  ["system", "You are a {role}. {instructions}"],
  ["human", "{user_input}"],
]);

const messages = await roleTemplate.formatMessages({
  role: "writing tutor",
  instructions: "Help improve writing by suggesting better word choices, sentence structure, and clarity.",
  user_input: "Make this better: The thing was very good and I liked it a lot.",
});
```

`formatMessages()` restituisce un `SystemMessage` e un `HumanMessage`. L'esempio 4 li stampa con il loro tipo:

```text
[system] You are a writing tutor. Help improve writing by suggesting better word choices, sentence structure, and clarity.
[human] Make this better: The thing was very good and I liked it a lot.
```

Con lo stesso template, l'esempio crea anche un revisore di codice. Nello stesso modo, `emailTemplate` usa quattro variabili (`tone`, `subject`, `recipient`, `key_points`) per scrivere email diverse con un'unica struttura.

`fromMessages`, a differenza di `fromTemplate`, non comunica a TypeScript i nomi delle variabili. Se ne dimentichi una, te ne accorgi solo durante l'esecuzione:

```text
Error: Missing value for input variable `user_input`
```

Se un valore resta sempre lo stesso, puoi fissarlo una volta per tutte con `partial()`: `await roleTemplate.partial({ role: "writing tutor" })` restituisce un nuovo template che chiede solo `instructions` e `user_input`.

### MessagesPlaceholder: la cronologia della conversazione

Un agente che conversa deve includere i messaggi precedenti. `MessagesPlaceholder` riserva un posto nel template per una lista di messaggi:

```ts
export const conversationalTemplate = ChatPromptTemplate.fromMessages([
  ["system", "You are a helpful AI assistant. Maintain context from previous messages."],
  new MessagesPlaceholder("chat_history"),
  ["human", "{input}"],
]);
```

Al posto di `chat_history` il template inserisce tutti i messaggi che gli passi, anche nessuno. Con uno scambio già nella cronologia, l'esempio 4 stampa:

```text
[system] You are a helpful AI assistant. Maintain context from previous messages.
[human] What's the capital of France?
[ai] The capital of France is Paris.
[human] What's the population of that city?
```

`chat_history` è una variabile obbligatoria come le altre: all'inizio della conversazione passa una lista vuota.

### Usare i template con il modello

[05-templates-with-llm.ts](./esempi/05-templates-with-llm.ts) collega ogni template al modello con `pipe()`:

```ts
const sentimentChain = sentimentTemplate.pipe(llm);

for (const text of texts) {
  const response = await sentimentChain.invoke({ text });
  console.log(`Result: ${response.text}`);
}
```

`pipe()` crea una catena: `invoke()` formatta il template con le variabili, poi passa il risultato al modello. Il testo di un `PromptTemplate` arriva al modello come un messaggio utente; i messaggi di un `ChatPromptTemplate` arrivano così come sono.

Per la conversazione, l'esempio aggiunge ogni scambio alla cronologia, così il secondo turno può chiedere la popolazione di _"that city"_:

```ts
const response = await conversationChain.invoke({ chat_history: chatHistory, input });
chatHistory.push(new HumanMessage(input), response);
```

### Buone pratiche per i template

1. **Nomi chiari per le variabili**: `user_input`, non `x`.
2. **Valori fissi con `partial()`**: non ripetere a ogni chiamata un valore che non cambia.
3. **Documentazione**: scrivi in un commento a cosa serve ogni template.
4. **Validazione**: controlla gli input prima di formattare il template.
5. **Riuso**: progetta template generici, che vadano bene per compiti simili.

## Combinare le tecniche

Le tecniche si combinano bene. `mathTutorTemplate`, in [prompts.ts](./esempi/prompts.ts), le usa tutte insieme:

```ts
export const mathTutorTemplate = ChatPromptTemplate.fromMessages([
  ["system", `You are a patient math tutor for middle school students.

Rules:
- Work through each problem carefully before answering.
- Reply with the final answer on the first line.
- Then list the calculations that check it, one operation per line.
- Do not include your intermediate notes or any other text.`],
  // Few-shot example: shows the expected format with a solved problem.
  ["human", "A bakery made 24 cookies. They sold 8 cookies and baked 10 more. How many do they have?"],
  ["ai", "Answer: 26 cookies\n24 - 8 = 16\n16 + 10 = 26"],
  new MessagesPlaceholder("chat_history"),
  ["human", "{question}"],
]);
```

1. Il **messaggio di sistema** fissa il ruolo, le regole e il formato.
2. Lo scambio `human`/`ai` è un **esempio few-shot** scritto come una conversazione: il modello vede una domanda e la risposta nel formato giusto.
3. **`MessagesPlaceholder`** inserisce la cronologia.
4. Le regole chiedono un **ragionamento accurato** e una **risposta verificabile**.

[06-combined-techniques.ts](./esempi/06-combined-techniques.ts) usa il template per due turni. Il secondo (_"And if 10 more passengers get on at the third stop?"_) ha senso solo grazie alla cronologia. Per ogni turno l'esempio stampa anche la risposta attesa, calcolata nel codice.

## Quando usare ogni tecnica

| Tecnica | Usala per |
|---|---|
| Zero-shot | Classificazioni semplici, domande di cultura generale, formattazioni standard |
| Few-shot | Compiti di un dominio specifico, formati di output personalizzati, risposte zero-shot poco coerenti |
| Messaggio di sistema | Definire ruolo e personalità, fissare regole di comportamento, vincolare l'output |
| Prompt orientati al ragionamento | Matematica, logica, decisioni in più passaggi, analisi complesse |
| Prompt template | Compiti ripetuti, agenti, applicazioni in produzione |

In generale:

1. **Parti semplice**: prova lo zero-shot prima di aggiungere esempi.
2. **Sii specifico nel messaggio di sistema**.
3. **Chiedi risultati verificabili** per i compiti complessi, non lunghi ragionamenti.
4. **Trasforma in template** i prompt che usi più di una volta.
5. **Prova e migliora**: correggi i prompt in base alle risposte che ottieni.

## Riepilogo

| Concetto | In breve | Nel codice |
|---|---|---|
| Zero-shot | Il compito, senza esempi | `await llm.invoke(prompt)` |
| Few-shot | Alcuni esempi risolti prima del compito | Esempi nel testo, oppure coppie `human`/`ai` |
| Messaggio di sistema | Ruolo, regole e formato | `new SystemMessage("...")` |
| Conversazione su più turni | Si invia ogni volta tutta la cronologia | `conversation.push(response)` |
| Prompt orientato al ragionamento | Lavoro accurato, risposta breve e verificabile | _"Reply with the final answer, then the arithmetic"_ |
| `PromptTemplate` | Un template che produce una stringa | `PromptTemplate.fromTemplate("... {text}")` |
| `ChatPromptTemplate` | Un template che produce una lista di messaggi | `ChatPromptTemplate.fromMessages([["system", "..."], ["human", "{input}"]])` |
| `MessagesPlaceholder` | Il posto per la cronologia | `new MessagesPlaceholder("chat_history")` |
| `pipe()` | Collega un template al modello | `template.pipe(llm)` |

## Prossimi passi

Finora le risposte del modello erano testo libero. Per controllarle abbiamo chiesto un formato preciso nel prompt, ma niente garantisce che il modello lo rispetti.

Nel [capitolo 10](../10-output-strutturato/) imparerai a ottenere un **output strutturato**: oggetti con uno schema Zod, che il codice può leggere direttamente.

Le tecniche di questo capitolo valgono in ogni nodo che chiama un modello. In un grafo puoi usare un template dentro un nodo, con `template.pipe(llm)`, e passargli i messaggi dello stato come cronologia.

---

**Capitolo precedente**: [Capitolo 8 - Routing con Command](../08-routing-con-command/)
**Capitolo successivo**: [Capitolo 10 - Output strutturato](../10-output-strutturato/): impara a ottenere dal modello oggetti con uno schema preciso.
