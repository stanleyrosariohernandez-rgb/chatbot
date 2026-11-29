
const API_URL = "http://localhost:3000/api";

// Función para enviar una pregunta al backend.
export async function enviarMensaje(pregunta) {
  try {
    const respuesta = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pregunta }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        datos.error || "No se pudo procesar la pregunta."
      );
    }

    return datos;
  } catch (error) {
    console.error("Error al comunicarse con el servidor:", error);
    throw error;
  }
}
