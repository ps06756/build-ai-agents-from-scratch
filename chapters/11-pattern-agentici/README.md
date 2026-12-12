# Capitolo 11: Pattern agentici

Nei capitoli precedenti hai imparato i mattoni di un agente AI: grafi, nodi, tool, routing e output strutturato. Ora vediamo i **pattern architetturali** che combinano questi mattoni in sistemi autonomi.

Ogni pattern è un modo diverso di organizzare un agente, con punti di forza e casi d'uso propri. In questo capitolo vedremo i più usati nei sistemi in produzione.

**Questo capitolo è concettuale**: niente codice da eseguire, solo idee e qualche breve estratto. Hai già tutti gli strumenti tecnici per implementare questi pattern.

## Cosa imparerai

Alla fine del capitolo conoscerai:

- **ReAct**: ragionare e agire in un ciclo
- **Plan-and-Execute**: pianificare prima di eseguire
- **Reflection**: criticare il proprio output e migliorarlo
- **sistemi multi-agente**: più agenti che collaborano
- **pattern per l'uso dei tool**: modi diversi di integrare i tool
- **agenti con memoria**: memoria a breve e a lungo termine
- **agenti gerarchici**: un manager che coordina dei worker
- **Router**: smistare le richieste verso il gestore giusto

Saprai anche confrontarli, combinarli e scegliere quello adatto al tuo problema.

## Un capitolo senza esempi

Questo capitolo non ha una cartella `esempi/`. I tre pattern principali hanno ciascuno un capitolo dedicato, con il codice completo:

| Pattern | Capitolo |
|---|---|
| ReAct | [Capitolo 12 - Agente ReAct](../12-agente-react/) |
| Plan-and-Execute | [Capitolo 13 - Agente piano ed esecuzione](../13-agente-piano-ed-esecuzione/) |
| Reflection | [Capitolo 14 - Agenti riflessivi](../14-agenti-riflessivi/) |

I diagrammi di questo capitolo usano gli stessi nomi dei nodi di quei capitoli. Come sempre, le frecce tratteggiate sono gli archi condizionali.

## 1. ReAct

### Che cos'è

ReAct sta per **Reasoning + Acting**, cioè ragionare e agire. L'agente alterna due fasi in un ciclo: pensa a cosa fare, poi lo fa.

### Come funziona

```text
Thought:     I need to find the weather in Paris
Action:      get_weather("Paris")
Observation: Paris: 18°C, sunny
Thought:     Now I have the weather, I can answer
Answer:      It's 18°C and sunny in Paris
```

**Il punto chiave**: prima di ogni azione l'agente **spiega il suo ragionamento**. Così vedi perché prende ogni decisione, e capisci più facilmente dove sbaglia.

In un grafo, ReAct è un ciclo tra un nodo che chiama il modello e un nodo che esegue i tool:

```mermaid
graph LR
  START([START]) --> reasoning
  reasoning -.-> tools --> reasoning
  reasoning -.-> END([END])
```

Il nodo `reasoning` decide se chiamare un tool o rispondere. Se chiama un tool, il risultato torna a `reasoning`, che ragiona di nuovo. È lo stesso ciclo che hai costruito con il tool calling automatico nel [capitolo 6](../06-tool-calling-automatico/).

### Componenti

1. **Pianificazione dell'azione**: l'LLM decide cosa fare dopo
2. **Scelta dell'azione**: in base allo stato corrente, sceglie quale tool usare
3. **Elaborazione dell'osservazione**: integra il risultato del tool nel ragionamento
4. **Iterazione**: ripete finché il compito non è completo

### Quando usarlo

- compiti che richiedono un ragionamento in più passi
- quando ti serve trasparenza: vedere perché l'agente ha preso una decisione
- problemi complessi, in cui non sai in anticipo quali passi serviranno
- quando è importante poter fare il debug del comportamento dell'agente

### Punti di forza e debolezze

| Punti di forza | Debolezze |
|---|---|
| **Trasparente**: vedi il ragionamento dell'agente | **Lento**: il ragionamento richiede chiamate in più all'LLM |
| **Flessibile**: si adatta a quello che osserva | **Costoso in token**: anche il testo del ragionamento consuma token |
| **Facile da correggere**: capisci dove qualcosa è andato storto | **Può ragionare troppo**: anche quando l'azione è ovvia |

### Esempi

Una ricerca che confronta due dati:

```text
Thought:     I need the latest GDP data for France
Action:      search_web("France GDP 2024")
Observation: France GDP is €2.8 trillion in 2024
Thought:     Now I need comparable data for Germany
Action:      search_web("Germany GDP 2024")
Observation: Germany GDP is €4.1 trillion in 2024
Answer:      Germany's GDP (€4.1T) is about 46% larger than France's (€2.8T)
```

Il debug di un programma:

```text
Thought:     I should look for where variable x is used
Action:      search_code("x")
Observation: x is used on line 45 but declared on line 50
Thought:     x is used before its declaration, so the declaration must move up
Answer:      Move the declaration of x from line 50 to before line 45
```

## 2. Plan-and-Execute

### Che cos'è

Con Plan-and-Execute (pianifica ed esegui) l'agente prima crea un **piano completo** per tutto il compito, poi esegue i passi del piano uno alla volta.

### Come funziona

1. **Pianificazione**: l'agente scrive il piano, per esempio:
   1. cercare i dati sui ricavi dell'azienda
   2. cercare i dati sulle spese
   3. calcolare il margine di profitto
   4. scrivere un report di sintesi
2. **Esecuzione**: esegue il passo 1, poi il 2, il 3 e il 4
3. **Conclusione**: restituisce il risultato finale

```mermaid
graph LR
  START([START]) --> planner --> executor
  executor -.-> executor
  executor -.-> finalizer --> END([END])
```

Il `planner` produce il piano, di solito come output strutturato (lo hai visto nel [capitolo 10](../10-output-strutturato/)). L'`executor` esegue un passo alla volta e torna su se stesso finché restano passi da fare. Il `finalizer` mette insieme i risultati.

### Componenti

1. **Planner**: crea un piano strutturato, diviso in passi
2. **Executor**: esegue i passi in ordine
3. **Tracciamento dei progressi**: tiene conto dei passi completati
4. **Replanner** (facoltativo): aggiorna il piano se qualcosa va storto

### Quando usarlo

- compiti ben definiti, con passi chiari
- quando pianificare in anticipo fa risparmiare tempo
- quando l'ordine di esecuzione conta
- quando è utile vedere tutto il piano prima di iniziare

### Punti di forza e debolezze

| Punti di forza | Debolezze |
|---|---|
| **Ordinato**: struttura chiara dall'inizio alla fine | **Rigido**: difficile adattarsi se la situazione cambia a metà |
| **Efficiente**: la pianificazione evita passi ridondanti | **Costo iniziale**: si pianifica prima di fare qualsiasi cosa |
| **Prevedibile**: sai cosa succederà prima di eseguire | **Pianificazione eccessiva**: può prevedere casi che non si presentano |
| **Tracciabile**: è facile seguire i progressi | **Unico punto di guasto**: un piano sbagliato porta a un'esecuzione sbagliata |

### Esempio

Un'analisi delle vendite:

```text
PLAN:
  1. Load sales data from Q1-Q4
  2. Calculate revenue per quarter
  3. Identify top-selling products
  4. Compare with previous year
  5. Generate insights report

EXECUTE:
  [Step 1] Loading data... done
  [Step 2] Calculating revenue... done
  [Step 3] Finding top products... done
  [Step 4] Year-over-year comparison... done
  [Step 5] Generating report... done
```

### Varianti

- **Plan-and-Execute adattivo**: dopo ogni passo l'agente può rifare il piano. Unisce la struttura della pianificazione alla flessibilità di ReAct.
- **Pianificazione gerarchica**: prima un piano ad alto livello, poi un piano dettagliato per ogni passo. Piani dentro i piani.

## 3. Reflection

### Che cos'è

Con la Reflection (autocritica) l'agente **critica il proprio output** e lo migliora a ogni iterazione. Un agente che usa questo pattern è un _agente riflessivo_.

### Come funziona

1. **Genera** una prima risposta
2. **Riflette** sulla risposta: cosa va bene? cosa manca? cosa si può migliorare?
3. **Migliora** la risposta in base alla critica
4. Ripete i passi 2 e 3 finché il risultato non è soddisfacente, o fino a un numero massimo di iterazioni

```mermaid
graph LR
  START([START]) --> generator --> reflector
  reflector -.-> generator
  reflector -.-> finalizer --> END([END])
```

### Componenti

1. **Generator**: crea la prima versione dell'output, poi quelle migliorate
2. **Reflector**: valuta l'output per qualità, completezza e correttezza
3. **Ciclo di miglioramento**: usa la critica per produrre una versione migliore
4. **Criterio di arresto**: decide quando l'output è abbastanza buono

Il criterio di arresto è la funzione di routing dell'arco condizionale che parte da `reflector`. Deve sempre prevedere un numero massimo di iterazioni, altrimenti il ciclo potrebbe non finire mai.

### Quando usarlo

- quando la qualità dell'output è fondamentale
- compiti creativi, come scrivere testi
- compiti con criteri di qualità soggettivi
- generazione e revisione di codice
- quando puoi permetterti più iterazioni

### Punti di forza e debolezze

| Punti di forza | Debolezze |
|---|---|
| **Qualità**: ogni iterazione migliora l'output | **Costoso**: più chiamate all'LLM per ogni compito |
| **Si corregge da solo**: trova i propri errori | **Lento**: le iterazioni richiedono tempo |
| **Sfumato**: può rifinire in base a criteri sottili | **Può stabilizzarsi**: la critica non sempre migliora l'output |
| **Autonomo**: non serve un intervento umano | **Può rifinire troppo**: cambia anche ciò che andava già bene |

### Esempio

La scrittura di una funzione:

```text
ITERATION 1
  Generate: [basic function]
  Reflect:  "This works but lacks error handling and types"

ITERATION 2
  Generate: [function with error handling and types]
  Reflect:  "Good, but missing documentation and the empty-input edge case"

ITERATION 3
  Generate: [complete function with docs and edge cases]
  Reflect:  "This looks complete and production-ready"
```

Con un saggio il ciclo è lo stesso: la critica segnala un'introduzione debole o argomenti senza prove, e la versione successiva li corregge.

## 4. Sistemi multi-agente

### Che cos'è

In un sistema multi-agente, più agenti specializzati lavorano insieme. Ognuno ha un ruolo, delle competenze o dei tool diversi.

### Come funziona

```mermaid
graph TD
  query([Richiesta]) --> coordinator
  coordinator --> research[research agent<br/>tool di ricerca]
  coordinator --> analysis[analysis agent<br/>tool sui dati]
  coordinator --> writing[writing agent<br/>tool di formattazione]
  coordinator --> review[review agent<br/>controllo qualità]
  research --> aggregate
  analysis --> aggregate
  writing --> aggregate
  review --> aggregate
  aggregate --> answer([Risposta finale])
```

In LangGraph.js ogni agente può essere un grafo a sé. Un grafo compilato si può aggiungere come nodo di un altro grafo, così il coordinatore lo chiama come un nodo qualsiasi:

```ts
const manager = new StateGraph(State)
  .addNode("research_agent", researchGraph) // un grafo compilato con .compile()
  // ...
```

### Componenti

1. **Coordinatore** (o manager): assegna i compiti agli agenti specializzati
2. **Agenti specializzati**: ognuno è esperto di un dominio
3. **Protocollo di comunicazione**: come gli agenti si scambiano le informazioni; in un grafo, di solito, lo stato condiviso
4. **Aggregatore**: combina i risultati dei vari agenti

### Quando usarlo

- compiti che richiedono competenze diverse
- workflow complessi, con fasi distinte
- quando sotto-compiti diversi richiedono tool diversi
- quando conta la scalabilità, con agenti eseguiti in parallelo
- quando è utile separare nettamente le responsabilità

### Punti di forza e debolezze

| Punti di forza | Debolezze |
|---|---|
| **Specializzazione**: ogni agente è esperto del suo dominio | **Complessità**: più parti da gestire |
| **Scalabilità**: gli agenti possono lavorare in parallelo | **Costo di coordinamento**: gli agenti devono comunicare |
| **Modularità**: è facile aggiungere, togliere o aggiornare un agente | **Debug**: è più difficile seguire un problema tra più agenti |
| **Separazione**: prompt e tool diversi per ogni agente | **Costo**: più agenti, più chiamate all'LLM |

### Architetture comuni

- **Hub-and-spoke (manager-worker)**: un manager al centro delega e i worker gli riportano i risultati. Se i livelli sono più di uno, è un agente gerarchico (vedi la [sezione 7](#7-agenti-gerarchici)).
- **Pipeline sequenziale**: `Agent 1 → Agent 2 → Agent 3 → output finale`. Ogni agente elabora il risultato e lo passa al successivo.
- **Dibattito o consenso**: più agenti discutono da prospettive diverse finché non arrivano a una risposta condivisa.

### Esempi

Un team di sviluppo software:

- **product manager**: definisce i requisiti
- **sviluppatore backend**: scrive il codice delle API
- **sviluppatore frontend**: crea l'interfaccia
- **QA**: testa e trova i bug
- **DevOps**: gestisce il rilascio

Una ricerca con report finale: un agente raccoglie le informazioni, uno le analizza, uno crea i grafici, uno scrive il report e un ultimo lo rivede.

## 5. Pattern per l'uso dei tool

I tool sono il modo in cui un agente agisce sul mondo. Ci sono diversi modi di integrarli.

### A. Tool calling diretto

L'agente chiama i tool quando servono:

```text
User:  What's the weather?
Agent: [calls get_weather("current_location")]
Agent: It's 22°C and sunny
```

**Quando usarlo**: per esigenze semplici, con pochi tool. È quello che hai fatto nei capitoli [5](../05-tool-calling-di-base/) e [6](../06-tool-calling-automatico/).

### B. Scelta dei tool con routing

L'agente prima decide quale **categoria** di tool usare, poi passa a un nodo con i tool di quella categoria:

```mermaid
graph LR
  query([Richiesta]) --> classify
  classify -.-> search_tools
  classify -.-> data_tools
  classify -.-> communication_tools
```

**Quando usarlo**: con molti tool, che conviene raggruppare. Un modello che vede meno tool alla volta sceglie più facilmente quello giusto.

### C. Catena di tool

L'output di un tool diventa l'input del successivo:

```text
search_web() → extract_data() → analyze_data() → visualize()
```

**Quando usarlo**: per sequenze di operazioni che si ripetono sempre uguali. Se la sequenza è fissa, non serve che sia l'LLM a deciderla: bastano archi normali tra i nodi.

### D. Tool in parallelo

Più tool vengono chiamati contemporaneamente:

```text
The user wants the weather in 5 cities
→ call get_weather for all 5 cities in parallel
→ aggregate the results
```

**Quando usarlo**: per chiamate indipendenti tra loro. Se il modello restituisce più tool call nello stesso messaggio, `ToolNode` le esegue tutte in parallelo (con `Promise.all`).

### E. Accesso condizionale ai tool

Alcuni tool sono disponibili solo in certi contesti o per certi utenti:

```ts
const userTools = [searchDocs];
const adminTools = [...userTools, deleteUser];

function modelFor(role: "admin" | "user") {
  return llm.bindTools(role === "admin" ? adminTools : userTools);
}
```

Il modello vede solo i tool che gli hai collegato con `bindTools`. Se un utente normale chiede di cancellare un account, il modello non ha nemmeno il tool per farlo.

**Quando usarlo**: per sicurezza, permessi e capacità che dipendono dal contesto. Ricordati di applicare lo stesso controllo anche al nodo che esegue i tool, non solo al modello.

## 6. Agenti con memoria

### Che cos'è

Un agente con memoria conserva delle informazioni tra un'interazione e l'altra, e le usa per rispondere meglio.

### Tipi di memoria

| Tipo | Che cosa contiene | Quanto dura |
|---|---|---|
| **A breve termine** (di sessione) | La conversazione in corso, il contesto immediato | Fino alla fine della sessione |
| **A lungo termine** (persistente) | Preferenze, fatti e storia dell'utente, salvati in un database | Tra una sessione e l'altra |
| **Di lavoro** | Risultati intermedi durante un compito | Fino alla fine del compito |
| **Episodica** | Interazioni passate specifiche: _"L'ultima volta mi hai chiesto di TypeScript…"_ | A lungo termine |
| **Semantica** | Conoscenze generali sull'utente: _"Preferisce un tono formale"_, _"Programma in TypeScript"_ | A lungo termine |

In LangGraph.js:

- la **memoria a breve termine** è un _checkpointer_, per esempio `MemorySaver`: salva lo stato del grafo per ogni conversazione, identificata da un `thread_id`
- la **memoria a lungo termine** è uno _store_, per esempio `InMemoryStore`: conserva dati che valgono per tutte le conversazioni
- la **memoria di lavoro** è lo stato del grafo stesso

```ts
const graph = builder.compile({
  checkpointer: new MemorySaver(), // memoria a breve termine, per thread
  store: new InMemoryStore(),      // memoria a lungo termine, tra i thread
});

const config = { configurable: { thread_id: "user-42" } };
await graph.invoke({ messages: [{ role: "user", content: "I prefer coffee over tea" }] }, config);
```

Se invochi di nuovo il grafo con lo stesso `thread_id`, il nodo riceve anche i messaggi delle invocazioni precedenti. Con un `thread_id` diverso, la conversazione riparte da zero.

### Come funziona

1. arriva la richiesta dell'utente
2. l'agente recupera i ricordi pertinenti
3. combina richiesta, ricordi e istruzioni in un prompt
4. l'LLM elabora il prompt e genera la risposta
5. l'agente salva i nuovi ricordi

### Quando usarlo

- esperienze personalizzate
- conversazioni con più scambi
- quando l'agente deve imparare le preferenze dell'utente
- quando serve continuità tra una sessione e l'altra

### Esempi

Un assistente personale:

```text
Session 1
  User:  I prefer coffee over tea
  Agent: [stores: preferred_drink = "coffee"]

Session 2
  User:  Suggest a breakfast place
  Agent: [retrieves: the user prefers coffee]
  Agent: Try Java House: excellent coffee and a good breakfast menu
```

Un assistente per la programmazione può ricordare il linguaggio preferito, i pattern che usi spesso, i bug già risolti e la struttura del progetto.

## 7. Agenti gerarchici

### Che cos'è

Un **agente manager** coordina diversi **agenti worker**, ognuno dei quali si occupa di un sotto-compito. È il caso più comune di sistema multi-agente.

### Come funziona

```mermaid
graph TD
  task([Compito]) --> plan[manager: pianifica e delega]
  plan --> w1[worker 1: sotto-compito A]
  plan --> w2[worker 2: sotto-compito B]
  plan --> w3[worker 3: sotto-compito C]
  w1 --> combine[manager: aggrega i risultati]
  w2 --> combine
  w3 --> combine
  combine --> answer([Risposta finale])
```

La gerarchia può avere due livelli (un manager e i suoi worker) o di più: un manager esecutivo coordina dei manager di reparto, che coordinano dei team lead, che coordinano dei worker.

### Responsabilità

| Il manager | I worker |
|---|---|
| Divide il compito in sotto-compiti | Eseguono il sotto-compito assegnato |
| Delega i sotto-compiti | Riportano i risultati al manager |
| Controlla i progressi | Chiedono aiuto se serve |
| Aggrega i risultati e ne controlla la qualità | Restano concentrati sul loro dominio |

### Quando usarlo

- compiti complessi che si possono dividere in sotto-compiti indipendenti
- quando sotto-compiti diversi richiedono competenze diverse
- quando conviene eseguire i sotto-compiti in parallelo
- quando servono coordinamento e aggregazione dei risultati

### Esempi

Un report aziendale trimestrale: il manager chiede i dati finanziari a un worker, l'andamento delle vendite a un altro, i risultati delle campagne di marketing a un terzo e i dati sul personale a un quarto. Poi unisce le sezioni nel report finale.

Lo sviluppo di un sito web, su tre livelli:

```mermaid
graph TD
  pm[project manager] --> be[backend lead]
  pm --> fe[frontend lead]
  pm --> qa[testing lead]
  be --> db[database worker]
  be --> api[API worker]
  fe --> ui[UI worker]
  fe --> ux[UX worker]
  qa --> unit[unit test worker]
  qa --> integration[integration test worker]
```

## 8. Router

### Che cos'è

Un Router è un agente specializzato che **classifica le richieste** e le inoltra al gestore più adatto.

### Come funziona

```mermaid
graph LR
  query([Richiesta]) --> router
  router -.-> technical_support
  router -.-> billing
  router -.-> general_inquiry
  router -.-> escalation
```

In un grafo, un Router è un nodo che classifica la richiesta, di solito con un LLM e l'output strutturato, seguito da un arco condizionale ([capitolo 3](../03-archi-condizionali/)) o da un `Command` ([capitolo 8](../08-routing-con-command/)).

### Tipi di routing

| Tipo | Criterio | Esempio |
|---|---|---|
| **Per intento** | Cosa vuole l'utente | "technical" → agente tecnico, "payment" → agente di fatturazione |
| **Per complessità** | Quanto è difficile la richiesta | Richiesta semplice → modello veloce ed economico; richiesta complessa → modello potente e costoso |
| **Per capacità** | Cosa serve per rispondere | Serve il tool X → l'agente che ha il tool X |
| **Per carico** | Chi è più libero | L'agente meno occupato, per bilanciare il lavoro |

### Quando usarlo

- richieste di tipo diverso, che vanno gestite in modo diverso
- quando hai più agenti specializzati
- quando conta ottimizzare costo, velocità o precisione
- quando i criteri di smistamento sono chiari

### Punti di forza

- **Efficienza**: l'agente giusto per ogni compito
- **Specializzazione**: ogni gestore si può ottimizzare per il suo caso
- **Scalabilità**: è facile aggiungere nuovi gestori
- **Risparmio**: usi gli agenti costosi solo quando servono

### Esempi

Un servizio clienti: un reset della password va a un agente automatico, una contestazione di fattura allo specialista della fatturazione, un bug tecnico al supporto di ingegneria, una domanda commerciale all'agente vendite.

Un sistema di moderazione: i contenuti chiaramente sicuri vengono approvati subito, quelli chiaramente dannosi rifiutati subito, quelli ambigui finiscono in una coda di revisione umana (un caso di human in the loop). Nel [capitolo 3](../03-archi-condizionali/) ne hai costruito una versione senza LLM.

## Confronto tra i pattern

| Pattern | Ideale per | Complessità | Costo | Velocità |
|---|---|---|---|---|
| **ReAct** | Ragionamento in più passi, trasparenza | Media | Medio | Bassa |
| **Plan-and-Execute** | Workflow strutturati, compiti prevedibili | Media | Medio | Media |
| **Reflection** | Output di alta qualità, compiti creativi | Bassa | Alto | Bassa |
| **Multi-agente** | Competenze diverse, lavoro in parallelo | Alta | Alto | Alta, se in parallelo |
| **Uso dei tool** | Estendere le capacità, compiere azioni | Bassa | Basso | Alta |
| **Con memoria** | Personalizzazione, continuità | Media | Medio | Media |
| **Gerarchico** | Compiti complessi e scomponibili | Alta | Medio | Media |
| **Router** | Classificazione, delega | Bassa | Basso | Alta |

## Combinare i pattern

Gli agenti reali spesso **combinano più pattern**. Alcuni esempi:

- **ReAct + memoria**: l'agente ragiona con ReAct, ma recupera anche le interazioni passate pertinenti e salva quello che impara.
- **Plan-and-Execute + Reflection**: crea il piano, esegue i passi, riflette sui risultati e, se serve, rifà il piano prima di continuare.
- **Router + gerarchico + ReAct**: un Router passa la richiesta a un manager, il manager la divide tra dei worker specializzati, e ogni worker usa ReAct per il suo sotto-compito.
- **Tool + memoria + Reflection**: l'agente recupera i ricordi, usa i tool per raccogliere informazioni nuove, valuta la qualità di quello che ha trovato, salva le nuove conoscenze e infine risponde.

## Scegliere il pattern giusto

Fatti queste domande:

1. **Quanto è complesso il compito?** Semplice e diretto: basta l'uso dei tool. In più passi, con ragionamento: ReAct. Complesso e scomponibile: Plan-and-Execute o un agente gerarchico.
2. **Che qualità serve?** La massima possibile: Reflection. Basta una risposta buona: esecuzione diretta.
3. **Quali competenze servono?** Un solo dominio: un solo agente. Più domini: un sistema multi-agente o gerarchico.
4. **Serve personalizzazione?** Se le risposte generiche vanno bene, niente memoria. Altrimenti, un agente con memoria.
5. **Serve trasparenza?** Se devi capire il ragionamento dell'agente: ReAct.
6. **Qual è il budget?** Con pochi token a disposizione, scegli i pattern più efficienti. Se la qualità conta più del costo: Reflection o multi-agente.
7. **Quanto deve essere veloce?** In tempo reale: pattern veloci, come il Router. Se puoi aspettare: Reflection o sistemi multi-agente complessi.

## Buone pratiche

1. **Parti semplice**: inizia con il pattern più semplice e aggiungi complessità solo se serve.
2. **Misura**: tieni traccia di tasso di successo, tempi di risposta, token consumati e soddisfazione degli utenti.
3. **Itera**: i pattern evolvono con l'uso reale. Raccogli il feedback degli utenti e usalo.
4. **Documenta le scelte**: scrivi perché hai scelto un pattern invece di un altro.
5. **Osserva**: aggiungi log per capire cosa fa l'agente e dove sbaglia.
6. **Testa i casi limite**: verifica che il pattern regga anche le situazioni insolite.
7. **Considera i costi**: bilancia la qualità con il consumo di token.

## Riepilogo

| Pattern | L'idea in una riga | In LangGraph.js |
|---|---|---|
| ReAct | Ragiona, agisci, osserva, ripeti | Ciclo tra un nodo del modello e un `ToolNode` |
| Plan-and-Execute | Prima il piano, poi l'esecuzione passo per passo | `planner` con output strutturato, `executor` in ciclo |
| Reflection | Genera, critica, migliora | Ciclo `generator` → `reflector`, con un limite di iterazioni |
| Multi-agente | Più specialisti che collaborano | Un grafo per agente, usati come nodi di un grafo più grande |
| Uso dei tool | Modi diversi di integrare i tool | `bindTools`, `ToolNode`, archi normali per le catene fisse |
| Con memoria | Contesto che dura nel tempo | `checkpointer` per il breve termine, `store` per il lungo termine |
| Gerarchico | Un manager che delega a dei worker | Grafi annidati su più livelli |
| Router | Smista ogni richiesta al gestore giusto | Classificazione seguita da un arco condizionale o da un `Command` |

Ogni pattern ha punti di forza e casi d'uso propri. Gli agenti migliori spesso ne combinano più di uno.

## Prossimi passi

Con le basi tecniche dei capitoli precedenti e le idee di questo capitolo, sei pronto a costruire agenti veri. Nei prossimi capitoli implementeremo i tre pattern principali:

- **capitolo 12**: un agente ReAct, che ragiona e usa i tool in un ciclo
- **capitolo 13**: un agente Plan-and-Execute, che pianifica prima di eseguire
- **capitolo 14**: un agente riflessivo, che migliora il proprio output con la Reflection

---

**Capitolo precedente**: [Capitolo 10 - Output strutturato](../10-output-strutturato/)
**Capitolo successivo**: [Capitolo 12 - Agente ReAct](../12-agente-react/): implementa il tuo primo agente con il pattern ReAct.
