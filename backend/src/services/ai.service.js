
import "dotenv/config";

const API_KEY = process.env.GEMINI_API_KEY;
const MODELO = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`;

const MAX_REINTENTOS = 3;

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function consultarGemini(body) {
  for (let intento = 0; intento <= MAX_REINTENTOS; intento++) {
    try {
      const respuesta = await fetch(URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY,
        },
        body: JSON.stringify(body),
      });

      if (respuesta.ok) {
        return await respuesta.json();
      }

      const error = await respuesta.text();

      const erroresTemporales = [429, 500, 502, 503, 504];

      if (
        erroresTemporales.includes(respuesta.status) &&
        intento < MAX_REINTENTOS
      ) {
        const espera = Math.pow(2, intento + 1) * 2000;

        console.log(
          `Gemini respondió ${respuesta.status}. Reintento ${
            intento + 1
          } de ${MAX_REINTENTOS} en ${espera / 1000} segundos.`
        );

        await esperar(espera);
        continue;
      }

      throw new Error(`Error de Gemini (${respuesta.status}): ${error}`);
    } catch (error) {
      if (
        error.message.startsWith("Error de Gemini") ||
        intento >= MAX_REINTENTOS
      ) {
        throw error;
      }

      const espera = Math.pow(2, intento + 1) * 2000;

      console.log(
        `Error de conexión con Gemini. Reintento ${
          intento + 1
        } de ${MAX_REINTENTOS} en ${espera / 1000} segundos.`
      );

      await esperar(espera);
    }
  }

  throw new Error("No fue posible obtener una respuesta de Gemini.");
}

export async function generarRespuesta(pregunta, fragmentos) {
  if (!fragmentos || fragmentos.length === 0) {
    return {
      respuesta:
        "No encontré información suficiente en el Estatuto Orgánico de la UASD para responder esa pregunta. Intenta formular una consulta relacionada con su contenido.",
      fuentes: [],
    };
  }

  if (!API_KEY) {
    throw new Error("No se encontró la variable GEMINI_API_KEY.");
  }

  const contexto = fragmentos
    .map(
      (fragmento) =>
        `[Página ${fragmento.pagina}]\n${fragmento.texto}`
    )
    .join("\n\n");

  const instrucciones = `
Eres UASD Estatuto AI, un asistente especializado en el Estatuto Orgánico de la UASD.

Tus instrucciones:
- Responde siempre en español.
- Utiliza un lenguaje claro, breve y académico.
- Utiliza exclusivamente el contexto proporcionado.
- No inventes información ni atribuciones.
- Identifica correctamente los organismos universitarios.
- Si falta información, indícalo claramente.
- Menciona los artículos cuando estén identificados en el contexto.
- Si la pregunta no está relacionada con el Estatuto, explica brevemente tu función.
`;

  const inicio = Date.now();

  const datos = await consultarGemini({
    systemInstruction: {
      parts: [
        {
          text: instrucciones,
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `PREGUNTA:
${pregunta}

CONTEXTO DEL ESTATUTO:
${contexto}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 400,
    },
  });

  const textoGenerado =
    datos.candidates?.[0]?.content?.parts
      ?.map((parte) => parte.text || "")
      .join("")
      .trim();

  if (!textoGenerado) {
    throw new Error("Gemini no generó una respuesta válida.");
  }

  const tiempoTotal = ((Date.now() - inicio) / 1000).toFixed(2);

  console.log("\n--- RENDIMIENTO GEMINI ---");
  console.log("Modelo:", MODELO);
  console.log("Tiempo total:", tiempoTotal, "segundos");
  console.log(
    "Tokens de entrada:",
    datos.usageMetadata?.promptTokenCount ?? "No disponible"
  );
  console.log(
    "Tokens generados:",
    datos.usageMetadata?.candidatesTokenCount ?? "No disponible"
  );
  console.log("--------------------------\n");

  return {
    respuesta: textoGenerado,
    fuentes: fragmentos.map((fragmento) => ({
      pagina: fragmento.pagina,
      similitud: Number(fragmento.similitud.toFixed(3)),
    })),
  };
}

