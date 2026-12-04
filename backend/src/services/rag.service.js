
import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INDEX_PATH = path.join(
  __dirname,
  "../../knowledge/estatuto-index.json"
);

const API_KEY = process.env.GEMINI_API_KEY;
const MODELO_EMBEDDING = "gemini-embedding-001";
const DIMENSIONES = 768;

let indice = null;

async function cargarIndice() {
  if (indice) return indice;

  const contenido = await fs.readFile(INDEX_PATH, "utf8");
  indice = JSON.parse(contenido);

  return indice;
}

async function generarEmbedding(pregunta) {
  if (!API_KEY) {
    throw new Error("No se encontró la variable GEMINI_API_KEY.");
  }

  const respuesta = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELO_EMBEDDING}:embedContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify({
        model: `models/${MODELO_EMBEDDING}`,
        content: {
          parts: [
            {
              text: pregunta,
            },
          ],
        },
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: DIMENSIONES,
      }),
    }
  );

  if (!respuesta.ok) {
    throw new Error(
      `Error generando embedding con Gemini: ${await respuesta.text()}`
    );
  }

  const datos = await respuesta.json();

  if (!datos.embedding?.values) {
    throw new Error("Gemini no devolvió un embedding válido.");
  }

  return datos.embedding.values;
}

function calcularSimilitud(vectorA, vectorB) {
  if (vectorA.length !== vectorB.length) {
    return 0;
  }

  let producto = 0;
  let magnitudA = 0;
  let magnitudB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    producto += vectorA[i] * vectorB[i];
    magnitudA += vectorA[i] ** 2;
    magnitudB += vectorB[i] ** 2;
  }

  if (magnitudA === 0 || magnitudB === 0) return 0;

  return producto / (Math.sqrt(magnitudA) * Math.sqrt(magnitudB));
}

// Recupera un artículo completo, aunque esté dividido en varios fragmentos.

function obtenerArticulo(numero, documentos) {
  const ordenados = [...documentos].sort((a, b) => a.id - b.id);
  const patronArticulo = /ART[IÍ]CULO\s+(\d+)/gi;

  // Buscar el artículo incluso si aparece en medio de un fragmento.
  const inicio = ordenados.findIndex((documento) => {
    return [...documento.texto.matchAll(patronArticulo)].some(
      (coincidencia) => Number(coincidencia[1]) === numero
    );
  });

  if (inicio === -1) return [];

  const articulo = [];

  for (let i = inicio; i < ordenados.length; i++) {
    let texto = ordenados[i].texto;

    if (i === inicio) {
      const coincidencias = [...texto.matchAll(patronArticulo)];

      const coincidencia = coincidencias.find(
        (c) => Number(c[1]) === numero
      );

      if (!coincidencia) break;

      texto = texto.slice(coincidencia.index);
    } else {
      const siguienteArticulo = texto.match(patronArticulo);

      if (siguienteArticulo) break;
    }

    articulo.push({
      ...ordenados[i],
      texto,
      similitud: 1,
    });
  }

  return articulo;
}

export async function buscarContexto(pregunta) {
  const documentos = await cargarIndice();

  // Generar el embedding de la pregunta utilizando Gemini.
  const vectorPregunta = await generarEmbedding(pregunta);

  // Comprobar que los embeddings almacenados sean compatibles.
  if (
    documentos.some(
      (documento) =>
        !documento.embedding ||
        documento.embedding.length !== DIMENSIONES
    )
  ) {
    throw new Error(
      "El índice del Estatuto no tiene embeddings compatibles con Gemini. Ejecuta nuevamente el indexador."
    );
  }

  const resultados = documentos.map((documento) => ({
    ...documento,
    similitud: calcularSimilitud(
      vectorPregunta,
      documento.embedding
    ),
  }));

  resultados.sort((a, b) => b.similitud - a.similitud);

  const relevantes = resultados
    .filter((documento) => documento.similitud >= 0.35)
    .slice(0, 4);

  // Detectar preguntas sobre las funciones o atribuciones del Rector.
  const preguntaSobreRector =
    /\b(rector|rectora)\b/i.test(pregunta) &&
    /\b(funciones|atribuciones|responsabilidades|responsabilidad)\b/i.test(
      pregunta
    );

  if (preguntaSobreRector) {
    const articulo38 = obtenerArticulo(38, documentos);

    const idsIncluidos = new Set(articulo38.map((d) => d.id));

    // Priorizar el artículo completo y conservar otros resultados relevantes.
    return [
      ...articulo38,
      ...relevantes.filter((d) => !idsIncluidos.has(d.id)).slice(0, 3),
    ];
  }

  return relevantes;
}

