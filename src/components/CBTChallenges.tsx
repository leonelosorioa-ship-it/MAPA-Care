import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { UserProgress, CBTTask } from '../types';
import { Brain, Smile, Activity, Heart, CheckCircle2, ChevronRight, Award, PenTool } from 'lucide-react';

interface CBTChallengesProps {
  userProgress: UserProgress;
}

const DEFAULT_CHALLENGES: Omit<CBTTask, 'completed' | 'completedAt' | 'clinicalNote'>[] = [
  {
    id: 'cbt_1_reencuadre',
    title: 'Desafiar Pensamientos Catastróficos',
    category: 'Reencuadre Cognitivo',
    description: 'Identifica un pensamiento de preocupación extrema hoy (ej: "Todo va a salir mal"). Escríbelo, analiza qué evidencia real tienes a favor y en contra, y transfórmalo en un pensamiento realista y alternativo.'
  },
  {
    id: 'cbt_2_activacion',
    title: 'Pequeño Logro Placentero',
    category: 'Activación Conductual',
    description: 'Dedica hoy 15 minutos exclusivos a realizar una actividad sencilla que te genere disfrute o paz (tomar un té caliente sin mirar el teléfono, escuchar una canción con atención plena o escribir un párrafo de tu diario).'
  },
  {
    id: 'cbt_3_mindfulness',
    title: 'Anclaje en el Presente (Técnica 5-4-3-2-1)',
    category: 'Mindfulness',
    description: 'Detente un minuto. Observa 5 cosas a tu alrededor, toca 4 texturas, escucha 3 sonidos diferentes, percibe 2 olores y saborea 1 sabor. Esta técnica te saca de bucles de rumiación mental y te ancla al aquí y ahora.'
  },
  {
    id: 'cbt_4_autocuidado',
    title: 'Establecer un Límite Compasivo',
    category: 'Autocuidado',
    description: 'Di "no" de forma asertiva pero amable a una petición hoy que ponga en juego tu descanso o energía. O define una hora límite para dejar de revisar notificaciones laborales.'
  }
];

export default function CBTChallenges({ userProgress }: CBTChallengesProps) {
  const [challenges, setChallenges] = useState<CBTTask[]>([]);
  const [selectedChallenge, setSelectedChallenge] = useState<CBTTask | null>(null);
  const [reflectionText, setReflectionText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cargar estados de retos de Firebase
  useEffect(() => {
    const fetchCompletedChallenges = async () => {
      try {
        const q = query(
          collection(db, 'tasks_cbt'),
          where('userId', '==', userProgress.uid)
        );
        const querySnapshot = await getDocs(q);
        const completedIds = new Map<string, { completedAt: string, clinicalNote: string }>();
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          completedIds.set(data.challengeId, {
            completedAt: data.completedAt,
            clinicalNote: data.clinicalNote || ''
          });
        });

        // Combinar retos por defecto con estados de completitud
        const loaded: CBTTask[] = DEFAULT_CHALLENGES.map((ch) => {
          const completionInfo = completedIds.get(ch.id);
          return {
            ...ch,
            completed: !!completionInfo,
            completedAt: completionInfo?.completedAt || null,
            clinicalNote: completionInfo?.clinicalNote || ''
          };
        });

        setChallenges(loaded);
      } catch (err) {
        console.error("Error cargando tareas CBT:", err);
        // Fallback local
        setChallenges(DEFAULT_CHALLENGES.map(ch => ({
          ...ch,
          completed: false,
          completedAt: null,
          clinicalNote: ''
        })));
      }
    };

    if (userProgress?.uid) {
      fetchCompletedChallenges();
    }
  }, [userProgress]);

  const handleCompleteChallenge = async () => {
    if (!selectedChallenge || !reflectionText.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();

      // Guardar registro de reto completado en Firestore
      await addDoc(collection(db, 'tasks_cbt'), {
        userId: userProgress.uid,
        challengeId: selectedChallenge.id,
        completedAt: now,
        clinicalNote: reflectionText.trim()
      });

      // Actualizar estado local
      setChallenges((prev) =>
        prev.map((ch) =>
          ch.id === selectedChallenge.id
            ? { ...ch, completed: true, completedAt: now, clinicalNote: reflectionText.trim() }
            : ch
        )
      );

      setSelectedChallenge(null);
      setReflectionText('');
      setIsSubmitting(false);
    } catch (err) {
      console.error("Error al completar reto:", err);
      setIsSubmitting(false);
      alert("Hubo un error al registrar tu reto en Firebase.");
    }
  };

  const getIcon = (category: string) => {
    switch (category) {
      case 'Reencuadre Cognitivo':
        return <Brain className="h-5 w-5 text-[#72C7CF]" />;
      case 'Activación Conductual':
        return <Activity className="h-5 w-5 text-[#DC6A9F]" />;
      case 'Mindfulness':
        return <Smile className="h-5 w-5 text-emerald-500" />;
      default:
        return <Heart className="h-5 w-5 text-amber-500" />;
    }
  };

  const completedCount = challenges.filter(c => c.completed).length;

  return (
    <div className="max-w-4xl mx-auto my-6 p-1 text-[#141414] font-sans">
      {/* Tarjeta Resumen */}
      <div className="bg-[#F7F0F6] border border-[#F5C4DD]/40 rounded-3xl p-6 mb-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div>
          <h3 className="text-xl font-extrabold text-[#141414] tracking-tight flex items-center gap-2">
            <Award className="h-6 w-6 text-[#DC6A9F]" /> Retos de Terapia Cognitivo-Conductual (CBT)
          </h3>
          <p className="text-xs text-gray-600 mt-1">
            Pequeñas acciones diarias estructuradas para reentrenar tu mente hacia la resiliencia y el autocuidado compasivo.
          </p>
        </div>
        <div className="text-center bg-white px-5 py-3 rounded-2xl border border-[#F5C4DD]/30 shadow-sm shrink-0">
          <span className="text-3xl font-extrabold text-[#72C7CF]">{completedCount}</span>
          <span className="text-sm font-semibold text-gray-400"> / {challenges.length}</span>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mt-1">Retos Completados</p>
        </div>
      </div>

      {/* Lista de Retos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {challenges.map((ch) => (
          <div
            key={ch.id}
            className={`border rounded-3xl p-5 transition-all flex flex-col justify-between relative bg-white ${
              ch.completed
                ? 'border-emerald-100 shadow-inner'
                : 'border-[#F5C4DD]/30 hover:border-[#72C7CF]/40 shadow-sm'
            }`}
          >
            {ch.completed && (
              <span className="absolute top-4 right-4 flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                <CheckCircle2 className="h-3.5 w-3.5" /> Completado
              </span>
            )}

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-gray-50 rounded-lg">
                  {getIcon(ch.category)}
                </span>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider bg-gray-100 px-2.5 py-1 rounded-md">
                  {ch.category}
                </span>
              </div>

              <h4 className="text-base font-bold text-[#141414] tracking-tight leading-snug">
                {ch.title}
              </h4>

              <p className="text-xs text-gray-600 leading-relaxed">
                {ch.description}
              </p>

              {ch.completed && ch.clinicalNote && (
                <div className="mt-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
                    <PenTool className="h-3 w-3" /> Tu reflexión clínica:
                  </p>
                  <p className="text-xs text-gray-700 italic mt-1 leading-relaxed">
                    "{ch.clinicalNote}"
                  </p>
                </div>
              )}
            </div>

            {!ch.completed && (
              <button
                onClick={() => setSelectedChallenge(ch)}
                className="w-full mt-4 py-2 bg-gray-50 hover:bg-[#72C7CF]/20 text-[#257279] hover:text-black font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                Comenzar Reto <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Modal para escribir reflexión sobre el reto */}
      {selectedChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#F5C4DD]/40 shadow-2xl p-6 text-[#141414]">
            <div className="flex items-center gap-2 mb-4">
              <span className="p-2 bg-pink-50 rounded-lg shrink-0">
                {getIcon(selectedChallenge.category)}
              </span>
              <div>
                <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest">Reto Diario • {selectedChallenge.category}</span>
                <h3 className="font-extrabold text-lg text-[#141414] leading-tight">{selectedChallenge.title}</h3>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed mb-4 p-3 bg-[#F7F0F6]/50 rounded-xl border border-[#F5C4DD]/20">
              {selectedChallenge.description}
            </p>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-800 flex items-center gap-1">
                Escribe tu reflexión o reencuadre aquí:
              </label>
              <textarea
                value={reflectionText}
                onChange={(e) => setReflectionText(e.target.value)}
                placeholder="Identifica tus pensamientos automáticos de hoy y escríbelos..."
                className="w-full bg-[#F7F0F6]/30 border border-[#F5C4DD]/30 rounded-xl p-3 text-sm focus:outline-none focus:border-[#72C7CF] h-32 text-black placeholder-gray-400 font-medium"
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setSelectedChallenge(null);
                  setReflectionText('');
                }}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl border border-[#F5C4DD]/30 text-gray-500 hover:bg-gray-50 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleCompleteChallenge}
                disabled={!reflectionText.trim() || isSubmitting}
                className="flex-1 py-2.5 bg-[#72C7CF] hover:bg-[#5bb2ba] text-black font-bold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
              >
                {isSubmitting ? 'Registrando...' : 'Marcar como Completado'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
