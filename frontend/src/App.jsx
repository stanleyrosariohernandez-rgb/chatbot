
import { useState } from "react";
import "./App.css";
import { enviarMensaje } from "./services/chatService";

const preguntasSugeridas = [
  "¿Cuál es la misión de la UASD?",
  "¿Qué es el Claustro Mayor?",
  "¿Cuáles son las funciones del Rector?",
  "¿Cuáles son los derechos de los estudiantes?",
  "¿Qué establece el Estatuto sobre la autonomía universitaria?",
  "¿Cuáles son los organismos de gobierno de la UASD?",
];

function App() {
  const [pregunta, setPregunta] = useState("");
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(false);

  async function enviarPregunta(texto = pregunta) {
    const mensaje = texto.trim();

    if (!mensaje || cargando) return;

    setMensajes((anteriores) => [
      ...anteriores,
      {
        tipo: "usuario",
        texto: mensaje,
      },
    ]);

    setPregunta("");
    setCargando(true);

    try {
      const datos = await enviarMensaje(mensaje);

      setMensajes((anteriores) => [
        ...anteriores,
        {
          tipo: "bot",
          texto: datos.respuesta,
          fuentes: datos.fuentes || [],
        },
      ]);
    } catch (error) {
      console.error("Error:", error);

      setMensajes((anteriores) => [
        ...anteriores,
        {
          tipo: "bot",
          texto:
            "No pude comunicarme con el servidor. Comprueba que el backend esté funcionando e inténtalo nuevamente.",
          fuentes: [],
        },
      ]);
    } finally {
      setCargando(false);
    }
  }

  function manejarEnvio(evento) {
    evento.preventDefault();
    enviarPregunta();
  }

  return (
    <div className="app">
      <header className="encabezado">
        <div className="logo">
          <div className="logo-icono">U</div>

          <div>
            <h1>UASD Estatuto AI</h1>
            <p>Asistente del Estatuto Orgánico</p>
          </div>
        </div>

        <span className="estado">
          <span className="estado-punto"></span>
          Asistente disponible
        </span>
      </header>

      <main className="contenido">
        <section className="bienvenida">
          <div className="bienvenida-icono">✦</div>

          <h2>¿En qué puedo ayudarte?</h2>

          <p>
            Consulta el Estatuto Orgánico de la Universidad
            Autónoma de Santo Domingo. Estoy aquí para ayudarte
            a comprender su contenido.
          </p>
        </section>

        {mensajes.length === 0 ? (
          <section className="preguntas">
            <h3>Preguntas sugeridas</h3>

            <div className="preguntas-grid">
              {preguntasSugeridas.map((item, indice) => (
                <button
                  className="pregunta-card"
                  key={indice}
                  onClick={() => enviarPregunta(item)}
                  disabled={cargando}
                >
                  <span>{item}</span>
                  <span className="flecha">↗</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="conversacion">
            {mensajes.map((mensaje, indice) => (
              <div
                className={`mensaje ${mensaje.tipo}`}
                key={indice}
              >
                {mensaje.tipo === "bot" && (
                  <div className="avatar-bot">U</div>
                )}

                <div className="mensaje-contenido">
                  <div className="mensaje-texto">
                    {mensaje.texto}
                  </div>

                  {mensaje.tipo === "bot" &&
                    mensaje.fuentes?.length > 0 && (
                      <div className="fuentes">
                        <h4>
                          <span>📖</span> Fuentes consultadas
                        </h4>

                        <div className="lista-fuentes">
                          {mensaje.fuentes.map((fuente, i) => (
                            <div
                              className="fuente-item"
                              key={`${fuente.pagina}-${i}`}
                            >
                              <span>
                                Página {fuente.pagina}
                              </span>

                              <span className="similitud">
                                Relevancia:{" "}
                                {(fuente.similitud * 100).toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>

                        <p className="fuentes-nota">
                          Referencias de los fragmentos recuperados
                          del Estatuto Orgánico de la UASD.
                        </p>
                      </div>
                    )}
                </div>
              </div>
            ))}

            {cargando && (
              <div className="mensaje bot">
                <div className="avatar-bot">U</div>
                <div className="mensaje-texto escribiendo">
                  Procesando tu pregunta...
                </div>
              </div>
            )}
          </section>
        )}

        <form className="formulario" onSubmit={manejarEnvio}>
          <input
            type="text"
            value={pregunta}
            onChange={(evento) => setPregunta(evento.target.value)}
            placeholder="Escribe tu pregunta sobre el Estatuto..."
            disabled={cargando}
          />

          <button
            type="submit"
            className="boton-enviar"
            disabled={!pregunta.trim() || cargando}
          >
            {cargando ? "Enviando..." : "Enviar"}
          </button>
        </form>

        <p className="nota">
          Las respuestas estarán fundamentadas en el Estatuto
          Orgánico de la UASD.
        </p>
      </main>
    </div>
  );
}

export default App;

