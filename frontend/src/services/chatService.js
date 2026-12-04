
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function enviarMensaje(pregunta) {
  const respuesta = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ pregunta })
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.error || "Error al comunicarse con el servidor.");
  }

  return datos;
}
