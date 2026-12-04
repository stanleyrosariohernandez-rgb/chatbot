
import "dotenv/config";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PDF_PATH = path.join(__dirname, "../knowledge/estatuto-uasd.pdf");
const INDEX_PATH = path.join(__dirname, "../knowledge/estatuto-index.json");

const API_KEY = process.env.GEMINI_API_KEY;
const MODELO = "gemini-embedding-001";
const DIMENSIONES = 768;
const TAMANO_LOTE = 20;
const ESPERA_ENTRE_LOTES = 20000;
const MAX_REINTENTOS = 5;

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function dividirEnFragmentos(texto, pagina) {
  const fragmentos = [];
  const tamano = 1200;
  const solapamiento = 180;
  let inicio = 0;

  while (inicio < texto.length) {
    const fin = inicio + tamano;
    const contenido = texto.slice(inicio, fin)
      .replace(/\s+/g, " ")
      .trim();

    if (contenido.length > 80) {
      fragmentos.push({
        pagina,
        texto: contenido
      });
    }

    inicio += tamano - solapamiento;
  }

  return fragmentos;
}

async function obtenerEmbeddings(textos) {
  if (!API_KEY) {
    throw new Error("No se encontró la variable GEMINI_API_KEY.");
  }

  for (let intento = 1; intento <= MAX_REINTENTOS; intento++) {
    const respuesta = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:batchEmbedContents`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY
        },
        body: JSON.stringify({
          requests: textos.map((texto) => ({
            model: `models/${MODELO}`,
            content: {
              parts: [{ text: texto }]
            },
            taskType: "RETRIEVAL_DOCUMENT",
            outputDimensionality: DIMENSIONES
          }))
        })
      }
    );

    if (respuesta.ok) {
      const datos = await respuesta.json();

      if (!datos.embeddings || datos.embeddings.length !== textos.length) {
        throw new Error(
          "La cantidad de embeddings no coincide con los textos enviados."
        );
      }

      return datos.embeddings.map((elemento) => {
        const valores = elemento.values;

        if (!valores || valores.length !== DIMENSIONES) {
          throw new Error(
            "Gemini devolvió un embedding con dimensiones incorrectas."
          );
        }

        return valores;
      });
    }

    const error = await respuesta.text();

    if (respuesta.status === 429 && intento < MAX_REINTENTOS) {
      const espera = intento * 20000;

      console.log(
        `Límite de Gemini alcanzado. Reintento ${intento}/${MAX_REINTENTOS - 1} en ${espera / 1000} segundos.`
      );

      await esperar(espera);
      continue;
    }

    throw new Error(`Error de Gemini (${respuesta.status}): ${error}`);
  }

  throw new Error("No se pudieron obtener los embeddings después de varios intentos.");
}

async function indexarEstatuto() {
  try {
    console.log("Iniciando procesamiento del Estatuto...");

    if (!API_KEY) {
      throw new Error("Configura GEMINI_API_KEY antes de indexar.");
    }

    await fs.access(PDF_PATH);

    const archivo = await fs.readFile(PDF_PATH);

    const documento = await pdfParse(archivo, {
      pagerender: async (pagina) => {
        const contenido = await pagina.getTextContent();

        const texto = contenido.items
          .map((elemento) => elemento.str)
          .join(" ");

        return texto + "\f";
      }
    });

    console.log("PDF leído correctamente.");
    console.log("Páginas detectadas:", documento.numpages);

    const paginas = documento.text.split("\f");
    const fragmentos = [];

    paginas.forEach((texto, indice) => {
      if (texto.trim().length > 0) {
        fragmentos.push(
          ...dividirEnFragmentos(texto, indice + 1)
        );
      }
    });

    if (fragmentos.length === 0) {
      throw new Error("No se pudo extraer texto del PDF.");
    }

    console.log("Fragmentos generados:", fragmentos.length);
    console.log("Modelo de embeddings:", MODELO);
    console.log("Dimensiones:", DIMENSIONES);
    console.log("Generando embeddings con Gemini...");

    const resultados = [];

    for (let i = 0; i < fragmentos.length; i += TAMANO_LOTE) {
      const grupo = fragmentos.slice(i, i + TAMANO_LOTE);

      const embeddings = await obtenerEmbeddings(
        grupo.map((fragmento) => fragmento.texto)
      );

      grupo.forEach((fragmento, indice) => {
        resultados.push({
          id: resultados.length + 1,
          pagina: fragmento.pagina,
          texto: fragmento.texto,
          embedding: embeddings[indice]
        });
      });

      console.log(
        `Procesados ${resultados.length} de ${fragmentos.length} fragmentos.`
      );

      if (i + TAMANO_LOTE < fragmentos.length) {
        console.log("Esperando 20 segundos antes del siguiente lote...");
        await esperar(ESPERA_ENTRE_LOTES);
      }
    }

    await fs.writeFile(
      INDEX_PATH,
      JSON.stringify(resultados),
      "utf8"
    );

    console.log("\n¡Indexación completada!");
    console.log("Total de fragmentos:", resultados.length);
    console.log("Modelo utilizado:", MODELO);
    console.log("Dimensiones:", DIMENSIONES);
    console.log("Archivo creado:", INDEX_PATH);

  } catch (error) {
    console.error("\nError al indexar el Estatuto:");
    console.error(error.message);
    process.exitCode = 1;
  }
}

indexarEstatuto();



