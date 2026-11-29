# Chatbot del Estatuto Orgánico de la UASD

## Descripción

El Chatbot del Estatuto Orgánico de la Universidad Autónoma de Santo Domingo (UASD) es una aplicación web que permite realizar consultas sobre el Estatuto Orgánico de la institución mediante inteligencia artificial.

El sistema utiliza procesamiento de lenguaje natural y una técnica de recuperación aumentada por generación (RAG) para buscar información relevante dentro del documento oficial y generar respuestas basadas en su contenido.

El objetivo es facilitar el acceso a la información institucional, permitiendo que los usuarios formulen preguntas en lenguaje natural y reciban respuestas de manera rápida y sencilla.

## Objetivos del proyecto

- Facilitar la consulta del Estatuto Orgánico de la UASD.
- Implementar un chatbot con inteligencia artificial.
- Recuperar información relevante del documento mediante RAG.
- Generar respuestas utilizando un modelo de lenguaje local.
- Proporcionar una interfaz web sencilla e intuitiva.

## Tecnologías utilizadas

### Frontend
- React
- JavaScript
- HTML5
- CSS3
- Vite

### Backend
- Node.js
- Express
- JavaScript
- API REST
- CORS

### Inteligencia artificial
- Ollama
- Qwen 2.5 1.5B Instruct
- Nomic Embed Text
- Embeddings vectoriales
- Recuperación aumentada por generación (RAG)

### Procesamiento documental
- PDF Parse
- División del documento en fragmentos de texto
- Generación de embeddings
- Búsqueda por similitud coseno

## Estructura del proyecto

```text
chatbot-estatuto-uasd/
│
├── backend/
│   ├── knowledge/
│   │   ├── estatuto-uasd.pdf
│   │   └── estatuto-index.json
│   │
│   ├── scripts/
│   │   └── indexar-estatuto.js
│   │
│   ├── src/
│   │   └── services/
│   │       ├── ai.service.js
│   │       └── rag.service.js
│   │
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
└── README.md
```

## Requisitos previos

Para ejecutar el proyecto se necesita:

- Node.js y npm.
- Ollama instalado.
- Los modelos `qwen2.5:1.5b-instruct` y `nomic-embed-text`.
- El documento PDF del Estatuto Orgánico de la UASD.

## Instalación

### 1. Clonar el repositorio

```bash
git clone URL_DEL_REPOSITORIO
cd chatbot-estatuto-uasd
```

### 2. Configurar Ollama

Descargar e instalar Ollama desde:

https://ollama.com/

Descargar los modelos necesarios:

```bash
ollama pull qwen2.5:1.5b-instruct
ollama pull nomic-embed-text
```

### 3. Configurar el backend

Entrar en la carpeta:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Crear un archivo `.env` a partir de `.env.example`.

Configuración:

```env
PORT=3000
OLLAMA_URL=http://localhost:11434
OLLAMA_CHAT_MODEL=qwen2.5:1.5b-instruct
OLLAMA_EMBED_MODEL=nomic-embed-text
```

### 4. Indexar el Estatuto

Colocar el documento oficial en:

```text
backend/knowledge/estatuto-uasd.pdf
```

Ejecutar:

```bash
npm run indexar
```

Este proceso lee el documento, lo divide en fragmentos, genera embeddings mediante Ollama y crea el índice utilizado por el sistema RAG.

El archivo generado es:

```text
backend/knowledge/estatuto-index.json
```

**Importante:** La indexación debe realizarse antes de iniciar el chatbot si todavía no existe el índice.

### 5. Iniciar el backend

Desde la carpeta `backend`:

```bash
npm run dev
```

El servidor estará disponible en:

```text
http://localhost:3000
```

### 6. Iniciar el frontend

Abrir otra terminal y entrar en la carpeta principal:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Iniciar la aplicación:

```bash
npm run dev
```

Vite mostrará la dirección local para acceder a la aplicación desde el navegador.

## Funcionamiento del sistema

El chatbot utiliza una arquitectura RAG (Retrieval-Augmented Generation).

El funcionamiento se desarrolla en las siguientes etapas:

1. El usuario escribe una pregunta en la interfaz web.
2. El frontend envía la consulta al backend mediante una solicitud HTTP.
3. El backend recibe la pregunta y solicita su embedding a Ollama.
4. El servicio RAG compara el embedding de la pregunta con los embeddings almacenados en el índice del Estatuto.
5. Se recuperan los fragmentos de texto más relevantes.
6. El modelo Qwen recibe la pregunta y el contexto recuperado.
7. Ollama genera una respuesta basada en la información proporcionada.
8. El backend devuelve la respuesta y las referencias de las páginas consultadas.
9. El frontend presenta el resultado al usuario.

## Endpoints principales

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/` | Comprueba el funcionamiento del backend. |
| GET | `/api/health` | Consulta el estado del servicio. |
| POST | `/api/chat` | Procesa una pregunta y devuelve una respuesta del chatbot. |

### Ejemplo de consulta

Solicitud:

```http
POST /api/chat
Content-Type: application/json
```

Cuerpo JSON:

```json
{
  "pregunta": "¿Qué establece el Estatuto sobre la autonomía universitaria?"
}
```

El sistema devuelve la pregunta, la respuesta generada y las fuentes correspondientes, incluyendo las páginas recuperadas y los datos de rendimiento.

## Rendimiento

El backend incorpora mediciones para evaluar el tiempo de procesamiento de las consultas:

- Tiempo de búsqueda RAG.
- Tiempo de generación de respuesta.
- Tiempo total de procesamiento.

Estas mediciones permiten observar el rendimiento de la recuperación documental y del modelo de inteligencia artificial.

## Consideraciones importantes

- Ollama debe estar instalado y funcionando para generar respuestas.
- Los modelos deben descargarse antes de utilizar el chatbot.
- El índice RAG se genera mediante el script de indexación.
- El archivo `.env` contiene configuración local y no debe publicarse.
- El tiempo de respuesta depende de las características del equipo donde se ejecute el modelo.
- La calidad de las respuestas depende de la información recuperada del documento.


