import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { UserProgress, ChatMessage } from '../types';
import { Send, Sparkles, Volume2, VolumeX, MessageSquare, BrainCircuit, Heart, Play, Pause } from 'lucide-react';

interface ClaraChatProps {
  userProgress: UserProgress;
}

export default function ClaraChat({ userProgress }: ClaraChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  
  // Para controlar qué mensaje se está reproduciendo
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Cargar historial de chat inicial desde Firestore
  useEffect(() => {
    const fetchChatHistory = async () => {
      try {
        const q = query(
          collection(db, 'chat_history'),
          where('userId', '==', userProgress.uid),
          orderBy('timestamp', 'asc'),
          limit(30)
        );
        const querySnapshot = await getDocs(q);
        const history: ChatMessage[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          history.push({
            id: doc.id,
            role: data.role,
            content: data.content,
            timestamp: data.timestamp,
            audioUrl: data.audioUrl || null
          });
        });

        if (history.length > 0) {
          setMessages(history);
        } else {
          // Mensaje de bienvenida inicial de Clara
          const welcomeMessage: ChatMessage = {
            id: 'welcome',
            role: 'assistant',
            content: `Hola, mi nombre es Clara. Soy tu mentora clínica y estoy aquí para brindarte contención emocional y un espacio 100% seguro y libre de juicios. ¿Cómo te sientes el día de hoy? Si te sientes abrumada, estresada o simplemente necesitas desahogarte, cuéntamelo.`,
            timestamp: Date.now()
          };
          setMessages([welcomeMessage]);
        }
      } catch (err) {
        console.error("Error cargando historial de Firestore:", err);
        // Fallback local en caso de error
        const welcomeMessage: ChatMessage = {
          id: 'welcome',
          role: 'assistant',
          content: `Hola, mi nombre es Clara. Soy tu mentora clínica y estoy aquí para brindarte contención emocional y un espacio 100% seguro y libre de juicios. ¿Cómo te sientes el día de hoy? Si te sientes abrumada, estresada o simplemente necesitas desahogarte, cuéntamelo.`,
          timestamp: Date.now()
        };
        setMessages([welcomeMessage]);
      }
    };

    if (userProgress?.uid) {
      fetchChatHistory();
    }
  }, [userProgress]);

  // Hacer scroll automático al final del chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Limpiar voces y audios al desmontar
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  const stopAllAudio = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    setPlayingMessageId(null);
  };

  // Función de síntesis de voz (Soporta ElevenLabs Backend o Fallback Web Speech Synthesis)
  const speakText = async (text: string, messageId: string) => {
    stopAllAudio();
    setPlayingMessageId(messageId);

    try {
      // 1. Intentar llamar al backend para síntesis de ElevenLabs
      const response = await fetch('/api/synthesize-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text })
      });

      const data = await response.json();

      if (data && !data.fallback && data.audioContent) {
        // Reproducir audio sintetizado de ElevenLabs (Base64)
        const audio = new Audio(data.audioContent);
        currentAudioRef.current = audio;
        audio.play();
        
        audio.onended = () => {
          setPlayingMessageId(null);
        };
        audio.onerror = () => {
          // Si falla el reproductor de audio, usamos el fallback
          fallbackSpeechSynthesis(text, messageId);
        };
      } else {
        // Fallback si no hay API key o si ElevenLabs falló
        fallbackSpeechSynthesis(text, messageId);
      }
    } catch (e) {
      console.error("Error al sintetizar voz con ElevenLabs, usando fallback nativo:", e);
      fallbackSpeechSynthesis(text, messageId);
    }
  };

  // Fallback con la API de síntesis del navegador en Español
  const fallbackSpeechSynthesis = (text: string, messageId: string) => {
    if (!window.speechSynthesis) {
      setPlayingMessageId(null);
      return;
    }

    const cleanText = text.replace(/[*#_`~]/g, ''); // Limpiar markdown para que suene natural
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'es-ES'; // Forzar voz en español

    // Intentar buscar una voz femenina española
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => 
      (v.lang.includes('es') && (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('clara') || v.name.toLowerCase().includes('monica')))
    ) || voices.find(v => v.lang.includes('es'));

    if (femaleVoice) {
      utterance.voice = femaleVoice;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setPlayingMessageId(null);
    };

    utterance.onerror = (event) => {
      console.error("SpeechSynthesis error:", event);
      setPlayingMessageId(null);
    };

    currentUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  // Manejar el envío de mensajes
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userText = inputMessage.trim();
    setInputMessage('');
    setIsLoading(true);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: Date.now()
    };

    // Agregar a la UI inmediatamente
    setMessages((prev) => [...prev, userMsg]);

    try {
      // Guardar mensaje del usuario en Firestore
      await addDoc(collection(db, 'chat_history'), {
        userId: userProgress.uid,
        role: 'user',
        content: userText,
        timestamp: userMsg.timestamp
      });

      // Obtener últimos mensajes como historial contextual (máximo 5)
      const chatHistoryForAPI = messages.slice(-5).map(m => ({
        role: m.role,
        content: m.content
      }));

      // Llamar a nuestro backend Express (/api/clara-chat)
      const response = await fetch('/api/clara-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userText,
          history: chatHistoryForAPI
        })
      });

      if (!response.ok) {
        throw new Error("Fallo en la comunicación con el servidor de IA Clara.");
      }

      const data = await response.json();
      const claraReply = data.response;

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: claraReply,
        timestamp: Date.now()
      };

      // Agregar respuesta de Clara a la UI
      setMessages((prev) => [...prev, assistantMsg]);

      // Guardar respuesta de Clara en Firestore
      await addDoc(collection(db, 'chat_history'), {
        userId: userProgress.uid,
        role: 'assistant',
        content: claraReply,
        timestamp: assistantMsg.timestamp
      });

      setIsLoading(false);

      // Si la voz está activada, reproducir respuesta automáticamente
      if (voiceEnabled) {
        speakText(claraReply, assistantMsg.id);
      }
    } catch (error: any) {
      console.error("Error en el chat con Clara:", error);
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `Disculpa, en este momento tengo problemas de conexión clínica en mis sistemas. Mantengo mi presencia contigo. Si estás en una crisis aguda, por favor pulsa el botón S.O.S. en la esquina inferior.`,
        timestamp: Date.now()
      };
      setMessages((prev) => [...prev, errorMsg]);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[650px] bg-white rounded-3xl border border-[#F5C4DD]/40 shadow-sm overflow-hidden text-[#141414] max-w-4xl mx-auto my-6 font-sans">
      {/* Cabecera del chat */}
      <div className="bg-[#F7F0F6]/80 px-6 py-4 border-b border-[#F5C4DD]/40 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-11 w-11 rounded-full bg-[#72C7CF] flex items-center justify-center text-white shadow-md font-bold text-lg">
              Cl
            </div>
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-[#141414] tracking-tight text-sm md:text-base">Mentora Clara</h3>
              <span className="inline-flex items-center gap-1 text-[10px] bg-[#72C7CF]/20 text-[#257279] px-2 py-0.5 rounded-full font-bold">
                <BrainCircuit className="h-3 w-3" /> IA Clínica
              </span>
            </div>
            <p className="text-[11px] text-gray-600 font-medium">Contención femenina interactiva y soporte emocional</p>
          </div>
        </div>

        {/* Toggles de sonido */}
        <button
          onClick={() => {
            if (playingMessageId) {
              stopAllAudio();
            } else {
              setVoiceEnabled(!voiceEnabled);
            }
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            playingMessageId 
              ? 'bg-[#DC6A9F] text-white animate-pulse'
              : voiceEnabled 
                ? 'bg-[#72C7CF]/20 text-[#257279] hover:bg-[#72C7CF]/30' 
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
          title={playingMessageId ? 'Detener voz activa' : voiceEnabled ? 'Silenciar voz por defecto' : 'Activar lectura automática'}
        >
          {playingMessageId ? (
            <>
              <Volume2 className="h-4 w-4" /> Detener Voz
            </>
          ) : voiceEnabled ? (
            <>
              <Volume2 className="h-4 w-4" /> Voz Activa
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4" /> Voz Silenciada
            </>
          )}
        </button>
      </div>

      {/* Caja de mensajes */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#F7F0F6]/10">
        <div className="text-center my-2">
          <span className="inline-block bg-[#F5C4DD]/20 text-[10px] font-bold text-[#DC6A9F] px-3 py-1 rounded-full border border-[#F5C4DD]/30">
            Sala de Contención Encriptada de {userProgress?.email || 'Paciente Anónima'}
          </span>
        </div>

        {messages.map((msg) => {
          const isClara = msg.role === 'assistant';
          const isPlaying = playingMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${isClara ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Avatar opcional */}
              {isClara ? (
                <div className="h-8 w-8 rounded-full bg-[#72C7CF] flex items-center justify-center text-white shrink-0 text-xs font-bold font-sans shadow-sm">
                  Cl
                </div>
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#DC6A9F] flex items-center justify-center text-white shrink-0 text-xs font-bold font-sans shadow-sm">
                  Yo
                </div>
              )}

              {/* Burbuja del mensaje */}
              <div
                className={`relative p-4 rounded-2xl shadow-sm border ${
                  isClara
                    ? 'bg-white border-[#F5C4DD]/20 rounded-tl-none text-[#141414]'
                    : 'bg-[#72C7CF] text-black border-transparent rounded-tr-none font-medium'
                }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                {/* Reproductor de audio para las burbujas de Clara */}
                {isClara && (
                  <div className="flex items-center gap-3 mt-3 pt-2 border-t border-[#F5C4DD]/20">
                    <button
                      onClick={() => isPlaying ? stopAllAudio() : speakText(msg.content, msg.id)}
                      className={`h-7 w-7 rounded-full flex items-center justify-center transition-transform active:scale-90 shadow-sm cursor-pointer ${
                        isPlaying ? 'bg-[#DC6A9F] text-white animate-pulse' : 'bg-[#72C7CF] text-black hover:bg-[#5bb2ba]'
                      }`}
                      title={isPlaying ? 'Pausar audio' : 'Escuchar respuesta de Clara'}
                    >
                      {isPlaying ? <Pause className="h-3 w-3 stroke-[3]" /> : <Play className="h-3 w-3 fill-current ml-0.5" />}
                    </button>
                    
                    {/* Visualizador de onda de audio */}
                    <div className="flex items-center gap-0.5 h-4">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((bar) => {
                        // Generar alturas de onda aleatorias o estáticas
                        const height = isPlaying 
                          ? [6, 12, 16, 8, 14, 10, 16, 12, 14, 6][bar - 1] 
                          : 4;
                        return (
                          <motion.span
                            key={bar}
                            animate={isPlaying ? {
                              height: [4, height, 4]
                            } : {
                              height: 4
                            }}
                            transition={{
                              duration: 0.8 + (bar % 3) * 0.2,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                            className={`w-0.5 rounded-full ${isPlaying ? 'bg-[#DC6A9F]' : 'bg-gray-300'}`}
                            style={{ height: '4px' }}
                          />
                        );
                      })}
                    </div>
                    
                    <span className="text-[10px] text-gray-500 font-mono">
                      {isPlaying ? 'Hablando...' : 'Escuchar voz'}
                    </span>
                  </div>
                )}

                {/* Timestamp */}
                <span className="block text-[9px] text-gray-400 mt-1.5 text-right font-mono">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}

        {/* Indicador de Escritura / Pensando */}
        {isLoading && (
          <div className="flex gap-3 max-w-[80%] mr-auto">
            <div className="h-8 w-8 rounded-full bg-[#72C7CF] flex items-center justify-center text-white shrink-0 text-xs font-bold shadow-sm">
              Cl
            </div>
            <div className="p-4 rounded-2xl bg-white border border-[#F5C4DD]/20 rounded-tl-none shadow-sm flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#72C7CF] animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-2 w-2 rounded-full bg-[#72C7CF] animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-2 w-2 rounded-full bg-[#72C7CF] animate-bounce" style={{ animationDelay: '300ms' }} />
              <span className="text-xs text-gray-400 font-sans ml-2">Clara está formulando una pauta de contención...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Formulario de entrada */}
      <form
        onSubmit={handleSendMessage}
        className="px-6 py-4 border-t border-[#F5C4DD]/30 bg-white flex gap-3 items-center"
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Escribe tu sentir o preocupación a Clara aquí..."
          disabled={isLoading}
          className="flex-1 bg-[#F7F0F6] border border-[#F5C4DD]/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#72C7CF] text-[#141414] placeholder-gray-500 font-medium"
        />
        <button
          type="submit"
          disabled={!inputMessage.trim() || isLoading}
          className="h-11 w-11 rounded-xl bg-[#72C7CF] hover:bg-[#5bb2ba] text-black flex items-center justify-center shrink-0 disabled:opacity-40 transition-all cursor-pointer shadow-sm active:scale-95"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>

      {/* Nota clínica de seguridad */}
      <div className="bg-[#F5C4DD]/10 px-6 py-2 border-t border-[#F5C4DD]/20 flex items-center justify-center gap-1 text-[10px] text-gray-500 font-semibold uppercase tracking-wider text-center">
        <Heart className="h-3 w-3 text-[#DC6A9F] fill-current" />
        <span>Espacio terapéutico privado. Si te sientes en peligro o crisis, usa el botón flotante S.O.S.</span>
      </div>
    </div>
  );
}
