
import "dotenv/config";
import express from "express";
import cors from "cors";

import { buscarContexto } from "./src/services/rag.service.js";
import { generarRespuesta } from "./src/services/ai.service.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  res.json({
    mensaje: "Backend del Chatbot Estatuto UASD funcionando",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    estado: "activo",
    proyecto: "Chatbot Estatuto UASD",
    inteligenciaArtificial: "Ollama local",
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { pregunta } = req.body;

    if (
      !pregunta ||
      typeof pregunta !== "string" ||
      !pregunta.trim()
    ) {
      return res.status(400).json({
        error: "Debes enviar una pregunta válida.",
      });
    }

    const inicioTotal = performance.now();

    console.log("\nPregunta recibida:", pregunta);

    // Medir búsqueda de contexto.
    const inicioRAG = performance.now();

    const fragmentos = await buscarContexto(pregunta.trim());

    const tiempoRAG = performance.now() - inicioRAG;

    console.log(`Tiempo RAG: ${(tiempoRAG / 1000).toFixed(2)} segundos`);
    console.log(`Fragmentos recuperados: ${fragmentos.length}`);

    // Medir generación de respuesta.
    const inicioIA = performance.now();

    const resultado = await generarRespuesta(
      pregunta.trim(),
      fragmentos
    );

    const tiempoIA = performance.now() - inicioIA;
    const tiempoTotal = performance.now() - inicioTotal;

    console.log(`Tiempo IA: ${(tiempoIA / 1000).toFixed(2)} segundos`);
    console.log(`Tiempo total: ${(tiempoTotal / 1000).toFixed(2)} segundos`);

    return res.json({
      pregunta: pregunta.trim(),
      respuesta: resultado.respuesta,
      fuentes: resultado.fuentes,
      rendimiento: {
        ragSegundos: Number((tiempoRAG / 1000).toFixed(2)),
        iaSegundos: Number((tiempoIA / 1000).toFixed(2)),
        totalSegundos: Number((tiempoTotal / 1000).toFixed(2)),
      },
    });
  } catch (error) {
    console.error("Error en el chatbot:", error);

    return res.status(500).json({
      error: "Ocurrió un error al procesar tu consulta.",
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    error: "La ruta solicitada no existe.",
  });
});

app.listen(PORT, () => {
  console.log(`Servidor funcionando en http://localhost:${PORT}`);
});
