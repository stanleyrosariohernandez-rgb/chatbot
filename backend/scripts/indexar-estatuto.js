
import "dotenv/config";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PDF_PATH = path.join(__dirname, "../knowledge/estatuto-uasd.pdf");
const INDEX_PATH = path.join(__dirname, "../knowledge/estatuto-index.json");

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODELO = process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text";

function dividirEnFragmentos(texto, pagina) {
  const fragmentos = [];
  const tamano = 1200;
  const solapamiento = 180;
  let inicio = 0;

  while (inicio < texto.length) {
    const fin = inicio + tamano;
    const contenido = texto.slice(inicio, fin).replace(/\s+/g, " ").trim();

    if (contenido.length > 80) {
      fragmentos.push({ pagina, texto: contenido });
    }

    inicio += tamano - solapamiento;
  }

  return fragmentos;
}

async function obtenerEmbeddings(textos) {
  const respuesta = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODELO,
      input: textos,
    }),
  });

  if (!respuesta.ok) {
    const error = await respuesta.text();
    throw new Error(`Error de Ollama: ${error}`);
  }

  const datos = await respuesta.json();
  return datos.embeddings;
}

async function indexarEstatuto() {
  try {
    console.log("Iniciando procesamiento del Estatuto...");

    await fs.access(PDF_PATH);

    const archivo = await fs.readFile(PDF_PATH);
    const documento = await pdfParse(archivo, {
  pagerender: async (pagina) => {
    const contenido = await pagina.getTextContent();

    const texto = contenido.items
      .map((elemento) => elemento.str)
      .join(" ");

    // Separador para identificar el final de cada página.
    return texto + "\f";
  },
});
    console.log("PDF leído correctamente.");
    console.log("Páginas detectadas:", documento.numpages);

    const paginas = documento.text.split("\f");
    const fragmentos = [];

    paginas.forEach((texto, indice) => {
      if (texto.trim().length > 0) {
        fragmentos.push(...dividirEnFragmentos(texto, indice + 1));
      }
    });

    if (fragmentos.length === 0) {
      throw new Error("No se pudo extraer texto del PDF.");
    }

    console.log("Fragmentos generados:", fragmentos.length);
    console.log("Generando embeddings con Ollama...");

    const resultados = [];

    for (let i = 0; i < fragmentos.length; i += 20) {
      const grupo = fragmentos.slice(i, i + 20);
      const embeddings = await obtenerEmbeddings(
        grupo.map((fragmento) => fragmento.texto)
      );

      if (embeddings.length !== grupo.length) {
        throw new Error("La cantidad de embeddings no coincide con los fragmentos.");
      }

      grupo.forEach((fragmento, indice) => {
        resultados.push({
          id: resultados.length + 1,
          pagina: fragmento.pagina,
          texto: fragmento.texto,
          embedding: embeddings[indice],
        });
      });

      console.log(`Procesados ${resultados.length} de ${fragmentos.length} fragmentos.`);
    }

    await fs.writeFile(INDEX_PATH, JSON.stringify(resultados), "utf8");

    console.log("\n¡Indexación completada!");
    console.log("Total de fragmentos:", resultados.length);
    console.log("Archivo creado:", INDEX_PATH);

  } catch (error) {
    console.error("\nError al indexar el Estatuto:");
    console.error(error.message);
    process.exitCode = 1;
  }
}

indexarEstatuto();

