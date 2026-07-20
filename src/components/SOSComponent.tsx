import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Wind, Volume2, VolumeX, X, ChevronDown, Heart, ShieldAlert } from 'lucide-react';

interface Helpline {
  country: string;
  number: string;
  name: string;
  hours: string;
}

const HELPLINES: Helpline[] = [
  { country: 'España 🇪🇸', number: '717 003 717', name: 'Teléfono de la Esperanza', hours: '24/7' },
  { country: 'España 🇪🇸', number: '024', name: 'Línea de Atención a la Conducta Suicida', hours: '24/7' },
  { country: 'México 🇲🇽', number: '800 911 2000', name: 'Línea de la Vida', hours: '24/7' },
  { country: 'México 🇲🇽', number: '55 5259 8121', name: 'SAPTEL (Apoyo Psicológico)', hours: '24/7' },
  { country: 'Colombia 🇨🇴', number: '192', name: 'Línea Nacional de Apoyo Emocional', hours: '24/7' },
  { country: 'Colombia 🇨🇴', number: '106', name: 'Línea de Escucha Psicológica', hours: '24/7' },
  { country: 'Argentina 🇦🇷', number: '135', name: 'Centro de Asistencia al Suicida', hours: '24/7' },
  { country: 'Argentina 🇦🇷', number: '011 5275 1135', name: 'Línea de Prevención del Suicidio', hours: '24/7' },
  { country: 'Chile 🇨🇱', number: '*4141', name: 'No Estás Solo (Línea de Prevención)', hours: '24/7' },
  { country: 'Chile 🇨🇱', number: '600 360 7777', name: 'Salud Responde', hours: '24/7' },
  { country: 'EE.UU. 🇺🇸', number: '988', name: 'Suicide & Crisis Lifeline (Español disponible)', hours: '24/7' },
  { country: 'EE.UU. 🇺🇸', number: '1-888-628-9454', name: 'Nacional de Prevención en Español', hours: '24/7' }
];

export default function SOSComponent() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState<string | null>(null);
  
  // Estados para la respiración 4-7-8
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathTimer, setBreathTimer] = useState(4);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Control del temporizador de respiración 4-7-8
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setBreathTimer((prev) => {
        if (prev <= 1) {
          // Cambiar de fase
          if (breathPhase === 'inhale') {
            setBreathPhase('hold');
            return 7; // 7 segundos reteniendo
          } else if (breathPhase === 'hold') {
            setBreathPhase('exhale');
            return 8; // 8 segundos exhalando
          } else {
            setBreathPhase('inhale');
            return 4; // 4 segundos inhalando
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, breathPhase]);

  // Manejar audio ambiental de emergencia
  useEffect(() => {
    if (isOpen) {
      // Iniciar el audio de forma interactiva y respetuosa
      setIsPlayingAudio(true);
      if (audioRef.current) {
        audioRef.current.play().catch((err) => {
          console.log('Autoplay bloqueado por el navegador, requiere interacción física.', err);
          setIsPlayingAudio(false);
        });
      }
    } else {
      setIsPlayingAudio(false);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }
  }, [isOpen]);

  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlayingAudio) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.log(e));
      }
      setIsPlayingAudio(!isPlayingAudio);
    }
  };

  const getPhaseText = () => {
    switch (breathPhase) {
      case 'inhale': return 'Inhala por la nariz suavemente...';
      case 'hold': return 'Retén el aire con calma...';
      case 'exhale': return 'Exhala lentamente por la boca...';
    }
  };

  const getPhaseColor = () => {
    switch (breathPhase) {
      case 'inhale': return 'border-[#72C7CF] bg-[#eefafb]';
      case 'hold': return 'border-[#F5C4DD] bg-[#fdf5f9]';
      case 'exhale': return 'border-[#DC6A9F] bg-[#fbf0f4]';
    }
  };

  return (
    <>
      {/* Botón flotante de pánico móvil (Vibrante Magenta) */}
      <button
        id="btn-sos-floating-panic"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#DC6A9F] text-white shadow-lg hover:scale-110 active:scale-95 transition-transform cursor-pointer"
        aria-label="Botón de Pánico S.O.S."
      >
        <ShieldAlert className="h-7 w-7 animate-pulse" />
      </button>

      {/* Audio de relajación precargado */}
      <audio
        ref={audioRef}
        src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3" // Audio relajante instrumental de piano
        loop
      />

      {/* Contenedor de Crisis S.O.S. */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="sos-overlay-crisis"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-black/95 text-white p-4 md:p-8"
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4 max-w-4xl mx-auto w-full">
              <div className="flex items-center gap-2">
                <span className="flex h-3.5 w-3.5 rounded-full bg-[#DC6A9F] animate-ping" />
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#F5C4DD]">
                  PROTOCOLO DE CONTENCIÓN S.O.S.
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleAudio}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                  title={isPlayingAudio ? 'Silenciar música' : 'Activar música relajante'}
                >
                  {isPlayingAudio ? <Volume2 className="h-5 w-5 text-[#72C7CF]" /> : <VolumeX className="h-5 w-5 text-gray-400" />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-[#DC6A9F] transition-colors cursor-pointer"
                  title="Cerrar protocolo"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Cuerpo del Protocolo */}
            <div className="flex-1 max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-6 mt-6 pb-8">
              
              {/* Columna Izquierda: Ejercicio de Respiración 4-7-8 */}
              <div className="md:col-span-6 flex flex-col items-center justify-center bg-white/5 rounded-2xl p-6 border border-white/10 relative overflow-hidden">
                <div className="absolute top-4 left-4 flex items-center gap-2 text-xs text-white/60 font-mono">
                  <Wind className="h-4 w-4 text-[#72C7CF]" />
                  <span>RESPIRACIÓN GUIADA 4-7-8</span>
                </div>

                <div className="text-center mt-4">
                  <p className="text-sm text-gray-300 max-w-xs mx-auto mb-6">
                    Esta técnica ralentiza el sistema nervioso simpático. Concéntrate en el círculo y sigue el conteo.
                  </p>
                </div>

                {/* Círculo Animado de Respiración */}
                <div className="relative flex items-center justify-center h-56 w-56 my-4">
                  {/* Círculo externo de onda */}
                  <motion.div
                    animate={{
                      scale: breathPhase === 'inhale' ? 1.5 : breathPhase === 'hold' ? 1.5 : 1,
                      opacity: breathPhase === 'hold' ? [0.4, 0.7, 0.4] : 0.3
                    }}
                    transition={{
                      duration: breathPhase === 'inhale' ? 4 : breathPhase === 'hold' ? 7 : 8,
                      ease: "easeInOut",
                      repeat: breathPhase === 'hold' ? Infinity : 0
                    }}
                    className="absolute inset-0 rounded-full border border-dashed border-white/20"
                  />

                  {/* Círculo principal interactivo */}
                  <motion.div
                    animate={{
                      scale: breathPhase === 'inhale' ? 1.4 : breathPhase === 'hold' ? 1.4 : 1
                    }}
                    transition={{
                      duration: breathPhase === 'inhale' ? 4 : breathPhase === 'hold' ? 7 : 8,
                      ease: "easeInOut"
                    }}
                    className={`flex flex-col items-center justify-center h-40 w-40 rounded-full border-4 shadow-xl transition-colors duration-500 text-black ${getPhaseColor()}`}
                  >
                    <span className="text-3xl font-extrabold font-mono text-gray-900">
                      {breathTimer}s
                    </span>
                    <span className="text-xs uppercase tracking-widest font-semibold mt-1 text-gray-700">
                      {breathPhase === 'inhale' ? 'Inhala' : breathPhase === 'hold' ? 'Retén' : 'Exhala'}
                    </span>
                  </motion.div>
                </div>

                {/* Subtexto descriptivo */}
                <div className="text-center mt-6 h-12">
                  <motion.p
                    key={breathPhase}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-lg font-medium text-[#72C7CF]"
                  >
                    {getPhaseText()}
                  </motion.p>
                </div>

                {/* Pequeños indicadores de progreso de fases */}
                <div className="flex gap-2 mt-2">
                  <span className={`h-2 w-8 rounded-full transition-colors duration-300 ${breathPhase === 'inhale' ? 'bg-[#72C7CF]' : 'bg-white/20'}`} />
                  <span className={`h-2 w-8 rounded-full transition-colors duration-300 ${breathPhase === 'hold' ? 'bg-[#F5C4DD]' : 'bg-white/20'}`} />
                  <span className={`h-2 w-8 rounded-full transition-colors duration-300 ${breathPhase === 'exhale' ? 'bg-[#DC6A9F]' : 'bg-white/20'}`} />
                </div>
              </div>

              {/* Columna Derecha: Acordeón de Líneas Telefónicas */}
              <div className="md:col-span-6 flex flex-col bg-white/5 rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 text-xs text-white/60 font-mono mb-4">
                  <Phone className="h-4 w-4 text-[#DC6A9F]" />
                  <span>TELÉFONOS CLÍNICOS DE EMERGENCIA</span>
                </div>

                <p className="text-sm text-gray-300 mb-6">
                  No estás sola. Psicólogas y voluntarias capacitadas te esperan al otro lado de estas líneas gratuitas y confidenciales. Elige tu país:
                </p>

                {/* Lista Acordeón */}
                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                  {/* Agrupar helplines por países únicos */}
                  {Array.from(new Set(HELPLINES.map(h => h.country))).map((countryName) => {
                    const countryHelplines = HELPLINES.filter(h => h.country === countryName);
                    const isExpanded = activeAccordion === countryName;

                    return (
                      <div key={countryName} className="border border-white/10 rounded-xl overflow-hidden bg-white/2">
                        <button
                          onClick={() => setActiveAccordion(isExpanded ? null : countryName)}
                          className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors text-left"
                        >
                          <span className="font-semibold text-[#F5C4DD]">{countryName}</span>
                          <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="bg-black/40 border-t border-white/5"
                            >
                              <div className="p-4 space-y-4">
                                {countryHelplines.map((helpline, idx) => (
                                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-white/5 pb-3 last:border-0 last:pb-0">
                                    <div>
                                      <p className="text-sm font-semibold text-white">{helpline.name}</p>
                                      <p className="text-xs text-gray-400">Horario: {helpline.hours}</p>
                                    </div>
                                    <a
                                      href={`tel:${helpline.number.replace(/\s+/g, '')}`}
                                      className="inline-flex items-center justify-center gap-2 bg-[#DC6A9F] hover:bg-[#c9538a] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                                    >
                                      <Phone className="h-4 w-4" />
                                      {helpline.number}
                                    </a>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 p-4 rounded-xl bg-white/5 border border-white/5 text-center">
                  <div className="flex justify-center gap-1.5 text-[#F5C4DD] mb-1">
                    <Heart className="h-5 w-5 fill-current text-[#DC6A9F]" />
                    <span className="text-sm font-semibold">Mensaje de Contención</span>
                  </div>
                  <p className="text-xs text-gray-300 italic">
                    "Respira profundo una vez más. Las emociones intensas son como olas en el océano: crecen, alcanzan un punto álgido y luego se disuelven. Permítete sentir esto sin juzgarte. Estamos contigo."
                  </p>
                </div>

              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
