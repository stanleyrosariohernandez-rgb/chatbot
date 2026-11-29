
import "dotenv/config";

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODELO = process.env.OLLAMA_CHAT_MODEL || "qwen2.5:1.5b-instruct";

export async function generarRespuesta(pregunta, fragmentos) {
  if (!fragmentos || fragmentos.length === 0) {
    return {
      respuesta:
        "No encontré información suficiente en el Estatuto Orgánico de la UASD para responder esa pregunta. Intenta formular una consulta relacionada con su contenido.",
      fuentes: [],
    };
  }

  const contexto = fragmentos
    .map(
      (fragmento) =>
        `[Página ${fragmento.pagina}]\n${fragmento.texto}`
    )
    .join("\n\n");

  const respuesta = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODELO,
      stream: false,
      keep_alive: "30m",
      options: {
  temperature: 0.2,
  num_predict: 140,
  num_ctx: 2048,
},
      messages: [
        {
          role: "system",
          content:
            "Eres UASD Estatuto AI, un asistente especializado en el Estatuto Orgánico de la UASD. Responde en español, de forma clara, breve y académica. Utiliza exclusivamente el contexto proporcionado. No inventes información ni atribuciones. Identifica correctamente los organismos universitarios. Si falta información, indícalo. Menciona los artículos cuando estén identificados en el contexto. Si la pregunta no está relacionada con el Estatuto, explica brevemente tu función.",
        },
        {
          role: "user",
          content: `PREGUNTA:\n${pregunta}\n\nCONTEXTO DEL ESTATUTO:\n${contexto}`,
        },
      ],
    }),
  });

  if (!respuesta.ok) {
    throw new Error(
      `Error generando respuesta: ${await respuesta.text()}`
    );
  }

  const datos = await respuesta.json();
  console.log("\n--- RENDIMIENTO OLLAMA ---");
console.log(
  "Carga del modelo:",
  (datos.load_duration / 1e9).toFixed(2),
  "segundos"
);
console.log(
  "Procesamiento del contexto:",
  (datos.prompt_eval_duration / 1e9).toFixed(2),
  "segundos"
);
console.log(
  "Generación de respuesta:",
  (datos.eval_duration / 1e9).toFixed(2),
  "segundos"
);
console.log("Tokens de entrada:", datos.prompt_eval_count);
console.log("Tokens generados:", datos.eval_count);
console.log("---------------------------\n");

  return {
    respuesta: datos.message.content,
    fuentes: fragmentos.map((fragmento) => ({
      pagina: fragmento.pagina,
      similitud: Number(fragmento.similitud.toFixed(3)),
    })),
  };
}
