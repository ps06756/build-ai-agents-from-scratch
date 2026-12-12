# Glossario e convenzioni di traduzione

Questo file fissa le scelte di traduzione, così che tutti i capitoli usino gli stessi termini.

## Cosa si traduce

- **In italiano**: i README, il testo didattico e i nomi delle cartelle (senza spazi, in minuscolo, con i trattini: `02-grafi-di-workflow-semplici`, `esempi/`).
- **In inglese**: tutto il codice, cioè identificatori, nomi dei file `.ts`, commenti, prompt, descrizioni dei tool e stringhe stampate.

## Termini

| Inglese | In italiano | Nota |
|---|---|---|
| agent | agente | |
| tool | tool | Non si traduce |
| tool calling | tool calling | Non si traduce |
| prompt | prompt | Non si traduce |
| workflow | workflow | Non si traduce |
| graph | grafo | |
| node | nodo | |
| edge | arco | Alla prima occorrenza: "archi (in inglese _edge_)" |
| conditional edge | arco condizionale | |
| state | stato | |
| reducer | reducer | Non si traduce; in corsivo alla prima occorrenza |
| merge | merge | Alla prima occorrenza: "unisce (il _merge_)" |
| routing | routing | Non si traduce |
| structured output | output strutturato | |
| schema | schema | |
| LLM | LLM | Maschile: "un LLM" |
| API key | API key | |
| agent loop | ciclo dell'agente | Alla prima occorrenza: "ciclo dell'agente (in inglese _agent loop_)" |
| tool call | tool call | Non si traduce; il plurale è "le tool call" |
| action, observation | azione, osservazione | Nella traccia di ReAct; alla prima occorrenza con l'inglese in corsivo |
| execution trace | traccia di esecuzione | |
| streaming, token, chatbot | streaming, token, chatbot | Non si traducono |
| session | sessione | |
| short-term / long-term memory | memoria a breve termine / a lungo termine | |
| checkpointer, store | checkpointer, store | Non si traducono; in corsivo alla prima occorrenza |
| prompt template | prompt template | Non si traduce |
| chain | chain | Non si traduce |
| conversation history | cronologia della conversazione | |
| replanning | ripianificazione | |
| extended thinking | ragionamento esteso | Alla prima occorrenza: "ragionamento esteso (_extended thinking_)" |
| reflector | revisore | Il nodo nel codice resta `reflector` |
| type guard | type guard | Non si traduce |
| rate limiting | rate limiting | Non si traduce |

## Nomi dei pattern

I nomi dei pattern agentici restano in inglese, perché è con questi nomi che li trovi in letteratura. Alla prima occorrenza aggiungi una breve spiegazione in italiano.

| Inglese | Nel testo | Nota |
|---|---|---|
| ReAct (Reasoning + Acting) | ReAct | L'originale scrive "ReACT"; la grafia corretta è "ReAct" |
| Plan-and-Execute | Plan-and-Execute | Alla prima occorrenza: "Plan-and-Execute (pianifica ed esegui)" |
| Reflection | Reflection | Alla prima occorrenza: "Reflection (autocritica)"; un agente che la usa è un "agente riflessivo" |
| multi-agent system | sistema multi-agente | |
| human in the loop | human in the loop | Non si traduce |
| zero-shot, few-shot, chain-of-thought | zero-shot, few-shot, chain-of-thought | Non si traducono |
| system message | messaggio di sistema | Alla prima occorrenza: "messaggio di sistema (system message)" |

## Capitoli

Usa questi titoli e queste cartelle in tutti i link tra capitoli, anche verso capitoli non ancora portati.

| Capitolo | Titolo | Cartella |
|---|---|---|
| 1 | Introduzione alla GenAI | `01-introduzione-alla-gen-ai` |
| 2 | Grafi di workflow semplici | `02-grafi-di-workflow-semplici` |
| 3 | Archi condizionali | `03-archi-condizionali` |
| 4 | Chiamare gli LLM nei grafi | `04-llm-nei-grafi` |
| 5 | Tool calling di base | `05-tool-calling-di-base` |
| 6 | Tool calling automatico | `06-tool-calling-automatico` |
| 7 | Pattern avanzati di ToolNode | `07-pattern-avanzati-di-toolnode` |
| 8 | Routing con Command | `08-routing-con-command` |
| 9 | Tecniche di prompting | `09-tecniche-di-prompting` |
| 10 | Output strutturato | `10-output-strutturato` |
| 11 | Pattern agentici | `11-pattern-agentici` |
| 12 | Agente ReAct | `12-agente-react` |
| 13 | Agente piano ed esecuzione | `13-agente-piano-ed-esecuzione` |
| 14 | Agenti riflessivi | `14-agenti-riflessivi` |
