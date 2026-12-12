/**
 * Print the graph as a Mermaid diagram.
 *
 * Paste the output into https://mermaid.live to see it,
 * or into a ```mermaid block in any Markdown file on GitHub.
 *
 * Run with:
 *   npx tsx chapters/02-grafi-di-workflow-semplici/esempi/03-draw-graph.ts
 */
import { graph } from "./article-graph.ts";

const drawable = await graph.getGraphAsync();
console.log(drawable.drawMermaid());
