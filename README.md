# Costruire agenti AI da zero

Impara a costruire agenti AI da zero con [LangGraph.js](https://github.com/langchain-ai/langgraphjs) e TypeScript. Questo corso, diviso in capitoli, parte dai concetti di base e arriva ad agenti autonomi con tool, memoria e workflow complessi.

Il corso è l'edizione italiana, riscritta in TypeScript, di [Build AI Agents From Scratch](https://github.com/ps06756/build-ai-agents-from-scratch) di Pratik Singhal, scritto in Python. Il testo è in italiano; il codice, i commenti e i prompt restano in inglese, come si usa di solito.

## Cosa imparerai

- i concetti e i pattern fondamentali di LangGraph
- a costruire workflow sequenziali e condizionali
- a integrare gli LLM nei workflow basati su grafi
- a creare tool che estendono le capacità di un LLM
- a costruire agenti che usano i tool in autonomia
- a gestire lo stato e il flusso dei dati
- a instradare l'esecuzione in base alle decisioni dell'LLM
- le tecniche di prompting che migliorano le risposte
- a ottenere dagli LLM output strutturato e tipizzato, con Zod
- i principali pattern agentici: ReAct, Plan-and-Execute e Reflection
- i sistemi multi-agente, a livello concettuale

## I capitoli

Ogni capitolo si basa su quelli precedenti. Ogni cartella contiene un `README.md` con la spiegazione e, tranne i capitoli concettuali, una cartella `esempi/` con il codice eseguibile.

| # | Capitolo | Argomenti | Serve una API key? |
|---|---|---|---|
| 1 | [Introduzione alla GenAI](./chapters/01-introduzione-alla-gen-ai/) | LLM, agenti, RAG, sessioni e memoria, tool, human in the loop | Sì |
| 2 | [Grafi di workflow semplici](./chapters/02-grafi-di-workflow-semplici/) | `StateGraph`, stato, nodi, archi, merge dello stato | No |
| 3 | [Archi condizionali](./chapters/03-archi-condizionali/) | Funzioni di routing, path map, diramazioni a più vie, uscita anticipata | No |
| 4 | [Chiamare gli LLM nei grafi](./chapters/04-llm-nei-grafi/) | Chiamate a Claude dai nodi, catene di chiamate, routing deciso dall'LLM | Sì |
| 5 | [Tool calling di base](./chapters/05-tool-calling-di-base/) | Creare tool con Zod, collegarli al modello, eseguirli a mano | In parte |
| 6 | [Tool calling automatico](./chapters/06-tool-calling-automatico/) | Il ciclo dell'agente, `ToolNode`, `toolsCondition`, streaming | In parte |
| 7 | [Pattern avanzati di ToolNode](./chapters/07-pattern-avanzati-di-toolnode/) | Più `ToolNode`, gestione degli errori, nodi di esecuzione personalizzati | In parte |
| 8 | [Routing con Command](./chapters/08-routing-con-command/) | `Command`, nodi che scelgono il passo successivo, uscita anticipata | In parte |
| 9 | [Tecniche di prompting](./chapters/09-tecniche-di-prompting/) | Zero-shot, few-shot, messaggi di sistema, prompt template | In parte |
| 10 | [Output strutturato](./chapters/10-output-strutturato/) | Schemi Zod, `withStructuredOutput`, validazione, routing tipizzato | In parte |
| 11 | [Pattern agentici](./chapters/11-pattern-agentici/) | ReAct, Plan-and-Execute, Reflection, sistemi multi-agente, router | Capitolo concettuale |
| 12 | [Agente ReAct](./chapters/12-agente-react/) | Ragionamento e azione a cicli, tracce osservabili, calcolatrice con mathjs | In parte |
| 13 | [Agente piano ed esecuzione](./chapters/13-agente-piano-ed-esecuzione/) | Piani strutturati, esecuzione passo per passo, confronto con ReAct | In parte |
| 14 | [Agenti riflessivi](./chapters/14-agenti-riflessivi/) | Autocritica, punteggi di qualità, miglioramento iterativo del codice | In parte |

"In parte" vuol dire che alcuni esempi del capitolo girano anche senza API key.

## Per iniziare

### Requisiti

- Node.js 22 o successivo
- una conoscenza di base di TypeScript
- una API key di Anthropic, che puoi ottenere su [console.anthropic.com](https://console.anthropic.com/)

### Installazione

1. Clona il repository:

   ```bash
   git clone https://github.com/gabrieledarrigo/build-ai-agents-from-scratch.git
   cd build-ai-agents-from-scratch
   ```

2. Installa le dipendenze:

   ```bash
   npm install
   ```

3. Copia `.env.example` in `.env` e inserisci la tua API key:

   ```bash
   cp .env.example .env
   ```

   Nel file `.env` puoi anche scegliere il modello con `ANTHROPIC_MODEL`. Il file `.env` è escluso da git: non condividerlo.

### Eseguire gli esempi

Gli esempi sono semplici file TypeScript che si eseguono con [tsx](https://tsx.is/) dalla cartella principale del repository. Per quelli che chiamano Claude, aggiungi `--env-file=.env`:

```bash
# Un esempio che non chiama il modello
npx tsx chapters/02-grafi-di-workflow-semplici/esempi/01-run-workflow.ts

# Un esempio che chiama Claude
npx tsx --env-file=.env chapters/04-llm-nei-grafi/esempi/01-blog-generator.ts
```

Senza API key, gli esempi che chiamano Claude si fermano subito con l'errore `Anthropic API key not found`. Ogni capitolo indica nel suo README quali esempi girano anche senza.

Per controllare i tipi di tutti gli esempi:

```bash
npm run typecheck
```

## Struttura del repository

```
build-ai-agents-from-scratch/
├── chapters/
│   ├── 01-introduzione-alla-gen-ai/
│   │   ├── README.md          ← la spiegazione, in italiano
│   │   └── esempi/            ← il codice, in TypeScript
│   ├── 02-grafi-di-workflow-semplici/
│   ├── ...
│   └── 14-agenti-riflessivi/
├── docs/
│   ├── checklist-per-la-produzione.md
│   ├── glossario.md           ← termini e convenzioni di traduzione
│   └── regole-di-porting.md   ← come è stato portato ogni capitolo
├── .env.example
├── package.json
└── tsconfig.json
```

## Percorso consigliato

1. Comincia dal **capitolo 1** per i concetti fondamentali della GenAI.
2. Con i **capitoli 2 e 3** impari la meccanica dei grafi e il routing.
3. Nel **capitolo 4** integri l'AI nei grafi.
4. Con i **capitoli 5 e 6** dai dei tool all'LLM.
5. Il **capitolo 7** mostra i pattern avanzati per agenti pronti per la produzione.
6. Il **capitolo 8** presenta un modo alternativo di fare routing, con `Command`.
7. Il **capitolo 9** insegna le tecniche di prompting.
8. Il **capitolo 10** spiega come ottenere risposte strutturate e tipizzate.
9. Il **capitolo 11** introduce i pattern agentici.
10. I **capitoli 12, 13 e 14** implementano i pattern ReAct, Plan-and-Execute e Reflection.

Il capitolo 8 è un'alternativa agli archi condizionali del capitolo 3: puoi usare l'uno o l'altro approccio, a seconda dei casi. Il capitolo 11 è concettuale e collega i pattern che implementi nei capitoli 12–14.

## Note per la produzione

Gli esempi sono pensati per imparare. Prima di collegare un agente a dati reali o a tool con effetti collaterali, leggi la [checklist per la produzione](./docs/checklist-per-la-produzione.md).

## Contribuire

I contributi sono benvenuti. Se trovi un errore o hai un suggerimento:

1. fai un fork del repository
2. crea un branch
3. apri una pull request

Se porti o modifichi un capitolo, segui le [regole di porting](./docs/regole-di-porting.md) e il [glossario](./docs/glossario.md).

## Licenza

Il progetto è distribuito con licenza MIT: vedi il file [LICENSE](LICENSE).

## Riconoscimenti

- [Build AI Agents From Scratch](https://github.com/ps06756/build-ai-agents-from-scratch) di Pratik Singhal, il corso originale in Python da cui nasce questa edizione
- [LangGraph.js](https://github.com/langchain-ai/langgraphjs), il framework per costruire workflow di agenti
- [LangChain.js](https://github.com/langchain-ai/langchainjs), il framework per applicazioni basate su LLM
- [Claude](https://www.anthropic.com/claude) di Anthropic, il modello usato negli esempi

---

**Pronto a costruire agenti AI?** Comincia dal [capitolo 1: Introduzione alla GenAI](./chapters/01-introduzione-alla-gen-ai/).
