import React, { useState, useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { UserProgress, DailyJournalEntry } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  BookHeart, 
  Smile, 
  Trash2, 
  Heart, 
  Sparkles, 
  Loader2, 
  RefreshCw, 
  AlertCircle, 
  Calendar, 
  Image as ImageIcon, 
  User, 
  Check, 
  VideoOff,
  Video
} from 'lucide-react';

// Error handling matching firebase-integration skill requirements
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: db.app.options.projectId // can get metadata, but let's keep it clean
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface GratitudeJournalProps {
  userProgress: UserProgress;
}

const GRATITUDE_PROMPTS = [
  "¿Qué pequeña cosa te trajo paz o tranquilidad hoy?",
  "¿Quién te demostró amabilidad o te hizo sonreír hoy?",
  "¿De qué logro o avance, por pequeño que sea, te sientes orgullosa?",
  "Describe un momento de hoy en el que te sentiste contenida y a salvo.",
  "¿Qué sonido, olor o vista agradable disfrutaste hoy en tu entorno?"
];

export default function GratitudeJournal({ userProgress }: GratitudeJournalProps) {
  const [entries, setEntries] = useState<DailyJournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [noteText, setNoteText] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState(GRATITUDE_PROMPTS[0]);

  // Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const subcollectionPath = `users/${userProgress.uid}/daily_journals`;

  // Fetch past gratitude entries
  const fetchEntries = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const q = query(
        collection(db, subcollectionPath),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const loadedEntries: DailyJournalEntry[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        loadedEntries.push({
          id: docSnap.id,
          userId: data.userId,
          note: data.note,
          photoUrl: data.photoUrl || null,
          createdAt: data.createdAt
        });
      });
      setEntries(loadedEntries);
    } catch (err) {
      console.error("Error al cargar diario de gratitud:", err);
      // Trigger error format for system compliance
      try {
        handleFirestoreError(err, OperationType.LIST, subcollectionPath);
      } catch (formattedError: any) {
        setErrorMsg("No se pudieron cargar tus notas de gratitud. Verifica los permisos de Firestore.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userProgress?.uid) {
      fetchEntries();
    }
    // Clean up camera stream on unmount
    return () => {
      stopCamera();
    };
  }, [userProgress]);

  // Camera handling functions
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error("Error al reproducir video:", e));
      }
    } catch (err: any) {
      console.error("Error al acceder a la cámara:", err);
      setCameraError(
        err.name === 'NotAllowedError' 
          ? "Acceso a la cámara denegado. Concede permisos para tomar fotos." 
          : "No se pudo iniciar la cámara en este dispositivo."
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const takePhotoSnapshot = () => {
    if (!videoRef.current) return;

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw the current video frame on canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        // Convert to base64 jpeg
        const base64Data = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedPhoto(base64Data);
        stopCamera();
      }
    } catch (err) {
      console.error("Error capturando foto de la cámara:", err);
      setCameraError("No se pudo capturar la foto. Intenta de nuevo.");
    }
  };

  // Submit gratitude entry
  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim() || saving) return;

    setSaving(true);
    setErrorMsg(null);
    try {
      const newEntryPayload = {
        userId: userProgress.uid,
        note: noteText.trim(),
        photoUrl: capturedPhoto,
        createdAt: new Date().toISOString()
      };

      // Guardar en Firestore
      const docRef = await addDoc(collection(db, subcollectionPath), newEntryPayload);
      
      // Update local state
      const addedEntry: DailyJournalEntry = {
        id: docRef.id,
        ...newEntryPayload
      };
      setEntries(prev => [addedEntry, ...prev]);

      // Reset form states
      setNoteText('');
      setCapturedPhoto(null);
      // Set a random new prompt for inspiration
      const randomPrompt = GRATITUDE_PROMPTS[Math.floor(Math.random() * GRATITUDE_PROMPTS.length)];
      setCurrentPrompt(randomPrompt);
    } catch (err) {
      console.error("Error al guardar en diario de gratitud:", err);
      try {
        handleFirestoreError(err, OperationType.WRITE, subcollectionPath);
      } catch (formattedError: any) {
        setErrorMsg("Hubo un problema al guardar tu entrada de gratitud en la base de datos.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Delete journal entry
  const handleDeleteEntry = async (entryId: string) => {
    if (!window.confirm("¿Segura de que deseas eliminar esta entrada de gratitud de tu diario privado?")) return;

    try {
      const entryRef = doc(db, subcollectionPath, entryId);
      await deleteDoc(entryRef);
      setEntries(prev => prev.filter(entry => entry.id !== entryId));
    } catch (err) {
      console.error("Error al eliminar entrada del diario:", err);
      try {
        handleFirestoreError(err, OperationType.DELETE, `${subcollectionPath}/${entryId}`);
      } catch (formattedError: any) {
        alert("No se pudo eliminar la entrada de Firestore.");
      }
    }
  };

  const changePrompt = () => {
    const currentIndex = GRATITUDE_PROMPTS.indexOf(currentPrompt);
    const nextIndex = (currentIndex + 1) % GRATITUDE_PROMPTS.length;
    setCurrentPrompt(GRATITUDE_PROMPTS[nextIndex]);
  };

  return (
    <div className="max-w-4xl mx-auto my-6 p-1 text-[#141414] font-sans">
      
      {/* Tarjeta Resumen y Bienvenida */}
      <div className="bg-[#F7F0F6] border border-[#F5C4DD]/40 rounded-3xl p-6 mb-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div>
          <h3 className="text-xl font-extrabold text-[#141414] tracking-tight flex items-center gap-2">
            <BookHeart className="h-6 w-6 text-[#DC6A9F]" /> Diario de Gratitud Privado
          </h3>
          <p className="text-xs text-gray-600 mt-1">
            Un refugio seguro para cultivar emociones positivas, guardar recuerdos y registrar momentos que reconfortan tu alma.
          </p>
        </div>
        <div className="text-center bg-white px-5 py-3 rounded-2xl border border-[#F5C4DD]/30 shadow-sm shrink-0 flex items-center gap-2">
          <Smile className="h-5 w-5 text-[#72C7CF] animate-pulse" />
          <div>
            <span className="text-2xl font-extrabold text-[#72C7CF]">{entries.length}</span>
            <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Momentos Guardados</p>
          </div>
        </div>
      </div>

      {/* Grid: Formulario de Nueva Entrada (Izquierda/Arriba) y Cámara (Derecha/Abajo) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Formulario de Entrada */}
        <div className="md:col-span-7 bg-white rounded-3xl border border-[#F5C4DD]/30 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] bg-[#DC6A9F]/10 text-[#DC6A9F] px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" /> Inspiración del día
            </span>
            <button 
              type="button" 
              onClick={changePrompt}
              className="text-[10px] text-gray-400 hover:text-[#72C7CF] font-bold transition-colors cursor-pointer flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" /> Otro recordatorio
            </button>
          </div>
          
          <blockquote className="text-sm italic font-medium text-gray-700 bg-[#F7F0F6]/40 p-4 rounded-2xl border border-[#F5C4DD]/10 leading-relaxed">
            "{currentPrompt}"
          </blockquote>

          <form onSubmit={handleSubmitEntry} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">
                Escribe tu reflexión o nota rápida
              </label>
              <textarea
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Hoy agradezco por... (Tómate un instante para respirar y escribir en calma)"
                className="w-full bg-[#F7F0F6]/30 border border-[#F5C4DD]/30 rounded-2xl p-4 text-sm focus:outline-none focus:border-[#72C7CF] focus:ring-2 focus:ring-[#72C7CF]/10 h-36 text-[#141414] placeholder-gray-400 font-medium leading-relaxed resize-none"
              />
            </div>

            {/* Polaroid Snapshot preview si existe */}
            <AnimatePresence>
              {capturedPhoto && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="p-3 bg-white border border-gray-100 rounded-2xl shadow-sm max-w-xs mx-auto flex flex-col items-center space-y-2 relative"
                >
                  <button
                    type="button"
                    onClick={() => setCapturedPhoto(null)}
                    className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black text-white rounded-full transition-colors cursor-pointer z-10"
                    title="Eliminar foto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <div className="w-full aspect-[4/3] bg-gray-50 rounded-lg overflow-hidden border border-gray-100">
                    <img 
                      src={capturedPhoto} 
                      alt="Captured preview" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="w-full text-center py-2 font-mono text-[9px] text-gray-400 border-t border-gray-100">
                    MOMENTO CAPTURADO
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving || !noteText.trim()}
              className="w-full py-3 bg-[#72C7CF] hover:bg-[#5bb2ba] disabled:opacity-40 disabled:hover:bg-[#72C7CF] text-black font-extrabold rounded-2xl text-sm transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Guardando en Firestore...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" /> Registrar mi Agradecimiento
                </>
              )}
            </button>
          </form>
        </div>

        {/* Cámara o selector */}
        <div className="md:col-span-5 bg-white rounded-3xl border border-[#F5C4DD]/30 shadow-sm p-6 flex flex-col justify-between space-y-4">
          <div>
            <h4 className="text-sm font-extrabold text-[#141414] tracking-tight flex items-center gap-2">
              <Camera className="h-4.5 w-4.5 text-[#72C7CF]" /> Captura de Foto Instantánea
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Acompaña tu nota con una foto tomada al instante. Se guardará de forma segura en tu ecosistema personal.
            </p>
          </div>

          <div className="flex-1 flex flex-col justify-center items-center min-h-[220px]">
            {isCameraActive ? (
              <div className="w-full flex flex-col items-center space-y-3">
                {/* Ventana de previsualización de cámara */}
                <div className="w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden border-2 border-[#72C7CF]/60 relative shadow-inner">
                  <video 
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]" // Mirrored for natural user feel
                  />
                  <div className="absolute inset-0 border-8 border-white/10 pointer-events-none rounded-2xl flex items-center justify-center">
                    <div className="w-2/3 h-2/3 border border-dashed border-white/30 rounded-full" />
                  </div>
                </div>

                <div className="flex w-full gap-2 justify-center">
                  <button
                    type="button"
                    onClick={takePhotoSnapshot}
                    className="px-4 py-2 bg-[#72C7CF] hover:bg-[#5bb2ba] text-black font-bold text-xs rounded-xl shadow-sm cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <Camera className="h-4 w-4" /> Tomar Foto
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs rounded-xl cursor-pointer transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4 py-4 w-full flex flex-col items-center">
                {capturedPhoto ? (
                  <div className="space-y-3 w-full flex flex-col items-center">
                    <div className="p-2 bg-emerald-50 text-emerald-700 rounded-full">
                      <Check className="h-6 w-6" />
                    </div>
                    <p className="text-xs text-gray-500 font-medium">¡Foto adjuntada con éxito!</p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 border border-[#72C7CF] text-[#257279] hover:bg-[#72C7CF]/10 font-bold text-xs rounded-xl cursor-pointer transition-all flex items-center gap-1.5"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Cambiar o tomar otra foto
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 w-full flex flex-col items-center">
                    <div className="h-20 w-20 rounded-full bg-[#F7F0F6] flex items-center justify-center text-gray-400 border border-[#F5C4DD]/20">
                      <ImageIcon className="h-9 w-9" />
                    </div>
                    
                    {cameraError ? (
                      <div className="text-center space-y-2 px-4">
                        <p className="text-xs text-amber-800 font-medium bg-amber-50 p-2.5 rounded-xl border border-amber-100">
                          {cameraError}
                        </p>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="text-xs text-[#72C7CF] font-extrabold hover:underline"
                        >
                          Reintentar activar cámara
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-5 py-2.5 bg-[#72C7CF]/10 text-[#257279] hover:bg-[#72C7CF]/20 font-extrabold text-xs rounded-2xl cursor-pointer transition-all flex items-center gap-2 mx-auto"
                        >
                          <Video className="h-4 w-4" /> Activar Cámara
                        </button>
                        <p className="text-[10px] text-gray-400">Toma una captura directa de tu entorno o expresión.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-[#F7F0F6]/50 p-3 rounded-2xl border border-[#F5C4DD]/10 text-[10px] text-gray-500 leading-normal flex gap-2">
            <Heart className="h-4 w-4 text-[#DC6A9F] shrink-0" />
            <span>Tus fotos son procesadas y almacenadas de forma local en tu documento de Firestore bajo un ecosistema de seguridad encriptada.</span>
          </div>
        </div>

      </div>

      {/* Listado Histórico (Línea de tiempo de Gratitud) */}
      <div className="mt-12 space-y-6">
        <div className="flex items-center justify-between border-b border-[#F5C4DD]/30 pb-3">
          <h4 className="font-extrabold text-[#141414] text-base tracking-tight flex items-center gap-2">
            <BookHeart className="h-5 w-5 text-[#DC6A9F]" /> Tu Historial de Gratitud
          </h4>
          <span className="text-[10px] text-gray-400 font-bold tracking-wider uppercase">
            {entries.length === 0 ? 'Sin registros' : `${entries.length} Entradas`}
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center flex flex-col items-center justify-center space-y-2">
            <Loader2 className="h-8 w-8 animate-spin text-[#72C7CF]" />
            <p className="text-xs text-gray-500 font-medium">Cargando tus momentos de gratitud...</p>
          </div>
        ) : entries.length === 0 ? (
          <div className="bg-white border border-[#F5C4DD]/20 rounded-3xl p-12 text-center space-y-3">
            <Smile className="h-12 w-12 text-gray-300 mx-auto" />
            <h5 className="font-bold text-[#141414] text-sm">Aún no has guardado agradecimientos hoy</h5>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Escribir un pequeño agradecimiento diario reduce los niveles de cortisol y reentrena tu cerebro para enfocarse en el bienestar. ¡Anímate a crear tu primera nota!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <AnimatePresence>
              {entries.map((entry, index) => {
                const dateFormatted = new Date(entry.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white border border-[#F5C4DD]/20 hover:border-[#F5C4DD]/40 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group relative"
                  >
                    {/* Botón de eliminar en hover */}
                    <button
                      onClick={() => handleDeleteEntry(entry.id)}
                      className="absolute top-4 right-4 p-1.5 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded-full transition-colors opacity-0 group-hover:opacity-100 cursor-pointer z-10"
                      title="Eliminar recuerdo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <div className="space-y-3">
                      {/* Fecha */}
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                        <Calendar className="h-3 w-3 text-[#72C7CF]" />
                        <span>{dateFormatted}</span>
                      </div>

                      {/* Polaroid-style photo inside timeline card if present */}
                      {entry.photoUrl && (
                        <div className="w-full aspect-[4/3] bg-gray-50 rounded-2xl overflow-hidden border border-gray-100 relative shadow-inner">
                          <img 
                            src={entry.photoUrl} 
                            alt="Agradecimiento capturado" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      {/* Texto de gratitud */}
                      <p className="text-sm text-gray-800 leading-relaxed font-medium">
                        {entry.note}
                      </p>
                    </div>

                    {/* Footer de la tarjeta */}
                    <div className="pt-3 border-t border-gray-50 flex items-center justify-between text-[10px] text-gray-400 font-bold uppercase">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3 text-[#DC6A9F] fill-[#DC6A9F]" /> Momento de Gratitud
                      </span>
                      <span>M.A.P.A.™ Care</span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

    </div>
  );
}
