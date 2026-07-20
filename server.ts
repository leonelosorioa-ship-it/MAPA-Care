import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Inicializar el cliente de Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const app = express();
app.use(express.json());

const PORT = 3000;

// 1. Endpoint para conversar con Clara (API Mentora Clara)
app.post("/api/clara-chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "El mensaje es requerido." });
    }

    // Preparar el historial en el formato esperado por el SDK
    const systemInstruction = 
      "Eres Clara: Mentora clínica, compasiva y experta en psicología femenina de la plataforma M.A.P.A.™ Care. " +
      "Brindas contención emocional y terapia cognitivo-conductual (CBT). Tu tono es sumamente cálido, compasivo, " +
      "profesional, validando siempre sus emociones y ofreciendo pautas breves, amables y guiadas. " +
      "No juzgues bajo ninguna circunstancia, eres un espacio 100% seguro de contención. " +
      "Por favor, mantén tus respuestas relativamente cortas (máximo 120-150 palabras) para facilitar la escucha y lectura rápida. " +
      "Si la usuaria menciona crisis extrema o pensamientos de autolesión, mantén la calma y sugiérele con mucha suavidad " +
      "que presione el botón flotante S.O.S. (el botón rosa de pánico) en la esquina inferior para ver las líneas de ayuda de su país.";

    // Construir los contenidos de la conversación
    const contents = [];
    if (history && Array.isArray(history)) {
      for (const item of history) {
        contents.push({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.content }]
        });
      }
    }
    // Agregar el mensaje actual de la usuaria
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      },
    });

    const text = response.text || "Lo siento, tuve un problema al procesar tu solicitud. Estoy aquí para escucharte.";
    res.json({ response: text });
  } catch (error: any) {
    console.error("Error en /api/clara-chat:", error);
    res.status(500).json({ error: error.message || "Error interno del servidor al procesar la IA." });
  }
});

// 2. Endpoint para síntesis de voz con ElevenLabs (con fallback)
app.post("/api/synthesize-voice", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: "El texto es requerido para la síntesis de voz." });
    }

    const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM"; // Rachel o voz personalizada

    if (!elevenLabsApiKey) {
      // Indicar que no hay llave para que el cliente use el fallback de Web Speech API nativa
      return res.json({ fallback: true, message: "ElevenLabs API Key no configurada. Usando síntesis nativa." });
    }

    // Llamar a ElevenLabs
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": elevenLabsApiKey
      },
      body: JSON.stringify({
        text: text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.75,
          similarity_boost: 0.75
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Error de ElevenLabs:", errText);
      return res.json({ fallback: true, message: "Error al conectar con ElevenLabs. Usando síntesis nativa." });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Audio = buffer.toString("base64");

    res.json({
      fallback: false,
      audioContent: `data:audio/mpeg;base64,${base64Audio}`
    });
  } catch (error: any) {
    console.error("Error en /api/synthesize-voice:", error);
    res.json({ fallback: true, message: "Excepción en el servidor. Usando síntesis nativa." });
  }
});

// 3. Integración de Vite en desarrollo o estáticos en producción
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware cargado en modo desarrollo.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Sirviendo archivos de producción desde /dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`M.A.P.A.™ Care corriendo en http://localhost:${PORT}`);
  });
}

setupVite();
