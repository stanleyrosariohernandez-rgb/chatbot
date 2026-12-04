
import "dotenv/config";

const API_KEY = process.env.GEMINI_API_KEY;
const MODELO = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`;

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

  const respuesta = await fetch(URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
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
    }),
  });

  if (!respuesta.ok) {
    const error = await respuesta.text();
    throw new Error(`Error de Gemini: ${error}`);
  }

  const datos = await respuesta.json();

  const textoGenerado =
    datos.candidates?.[0]?.content?.parts
      ?.map((parte) => parte.text || "")
      .join("")
      .trim();

  if (!textoGenerado) {
    throw new Error(
      "Gemini no generó una respuesta válida."
    );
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

