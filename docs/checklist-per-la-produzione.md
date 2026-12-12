# Checklist per la produzione

Gli esempi del corso insegnano i pattern fondamentali. Prima di usare un agente con utenti o sistemi reali, aggiungi questi controlli.

- Usa un ID di thread univoco e un checkpointer per ogni conversazione, e definisci per quanto tempo conservare i dati e come cancellarli.
- Imposta limiti di ricorsione e di iterazioni, timeout, tentativi ripetuti con backoff, annullamento, e chiavi di idempotenza per i tool con effetti collaterali.
- Chiedi l'approvazione di una persona prima di azioni finanziarie, distruttive, di comunicazione verso l'esterno o che cambiano dei permessi.
- Valida gli input dei tool con schemi e allowlist. Tratta il testo recuperato e l'output dei tool come input non fidato, non come istruzioni.
- Registra nei log il modello, la versione del prompt, le chiamate ai tool, la latenza, i token usati, il costo, gli errori e il risultato finale. Non registrare segreti o dati personali non necessari.
- Valuta ogni modifica su un dataset rappresentativo, che includa errori dei tool, prompt injection e i casi di rifiuto e di approvazione.

Durante lo sviluppo usa tool simulati e dati di test deterministici. Esegui i test che chiamano il provider solo con credenziali configurate esplicitamente e un budget limitato.
