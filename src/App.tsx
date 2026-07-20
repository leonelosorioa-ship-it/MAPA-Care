import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './lib/firebase';
import { signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { UserProgress } from './types';
import SOSComponent from './components/SOSComponent';
import ClinicalEvaluator from './components/ClinicalEvaluator';
import ClaraChat from './components/ClaraChat';
import CBTChallenges from './components/CBTChallenges';
import GratitudeJournal from './components/GratitudeJournal';
import AdminDashboard from './components/AdminDashboard';
import { Brain, Sparkles, LogOut, Settings, Award, MessageSquare, ShieldAlert, Heart, Calendar, Lock, BookHeart } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminMode, setAdminMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'cbt' | 'journal'>('chat');

  // Registro del expediente clínico del usuario (ficticio/autenticación)
  const [emailInput, setEmailInput] = useState('');
  const [initialMood, setInitialMood] = useState('anxious');
  const [isRegistering, setIsRegistering] = useState(false);

  // Monitorear el estado de autenticación de Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Cargar datos del usuario desde Firestore
        await loadUserProgress(currentUser.uid);
      } else {
        setUser(null);
        setUserProgress(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const loadUserProgress = async (uid: string) => {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        setUserProgress(userSnap.data() as UserProgress);
      } else {
        // Inicializar por defecto si por alguna razón no se creó
        const defaultProgress: UserProgress = {
          uid: uid,
          email: 'paciente.anonima@mapacare.com',
          subscriptionActive: true,
          accessLevel: 'premium',
          renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
          mood: 'calm',
          joinedAt: new Date().toISOString(),
          lastEvaluationDate: null,
          evaluationsCount: 0
        };
        await setDoc(userRef, defaultProgress);
        setUserProgress(defaultProgress);
      }
    } catch (error) {
      console.error("Error al cargar progreso clínico de Firestore:", error);
    } finally {
      setLoading(false);
    }
  };

  // Crear nuevo expediente clínico (Suscripción Premium Activa)
  const handleCreateExpediente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;

    setIsRegistering(true);
    try {
      // 1. Iniciar sesión anónima en Firebase Auth
      const userCredential = await signInAnonymously(auth);
      const uid = userCredential.user.uid;

      // 2. Crear documento de usuario premium en la colección 'users' de Firestore
      const renewal = new Date();
      renewal.setDate(renewal.getDate() + 30);

      const newProgress: UserProgress = {
        uid: uid,
        email: emailInput.trim(),
        subscriptionActive: true,
        accessLevel: 'premium',
        renewalDate: renewal.toLocaleDateString(),
        mood: initialMood,
        joinedAt: new Date().toISOString(),
        lastEvaluationDate: null, // Forzar la primera evaluación bimensual obligatoria
        evaluationsCount: 0
      };

      await setDoc(doc(db, 'users', uid), newProgress);
      setUserProgress(newProgress);
    } catch (error) {
      console.error("Error al crear expediente clínico en Firebase:", error);
      alert("Hubo un problema al crear tu expediente en Firebase. Revisa la consola.");
    } finally {
      setIsRegistering(false);
    }
  };

  const handleSignOut = async () => {
    if (window.confirm("¿Deseas cerrar tu sesión clínica de contención?")) {
      stopAllVoices();
      await signOut(auth);
    }
  };

  const stopAllVoices = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const handleEvaluationCompleted = (updatedUser: UserProgress) => {
    setUserProgress(updatedUser);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F0F6] flex flex-col items-center justify-center text-black p-4">
        <div className="h-12 w-12 border-4 border-[#72C7CF] border-t-transparent animate-spin rounded-full mb-4" />
        <h2 className="text-lg font-bold">M.A.P.A.™ Care</h2>
        <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-semibold">Cargando Ecosistema de Contención...</p>
      </div>
    );
  }

  // 1. Pantalla de Creación de Expediente Clínico (Si no está logueado)
  if (!user || !userProgress) {
    return (
      <div className="min-h-screen bg-[#F7F0F6] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-3xl border border-pink-100 shadow-2xl p-8 space-y-6 text-gray-900"
        >
          {/* Logo y Encabezado */}
          <div className="text-center space-y-2">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-[#72C7CF] flex items-center justify-center text-white shadow-lg shadow-[#72C7CF]/20">
              <Heart className="h-9 w-9 fill-current" />
            </div>
            <h1 className="text-2xl font-extrabold text-black tracking-tight mt-4">
              M.A.P.A.™ Care
            </h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Ecosistema Clínico de Contención Femenina
            </p>
          </div>

          <div className="bg-[#eefafb] border border-[#72C7CF]/30 rounded-2xl p-4 text-center">
            <span className="text-[10px] font-extrabold uppercase tracking-widest bg-[#72C7CF]/20 text-[#257279] px-2.5 py-1 rounded-full">
              Suscripción Mensual Activa
            </span>
            <p className="text-xs text-gray-700 font-medium mt-2 leading-relaxed">
              Estás accediendo a la versión Premium ($24.99/mes) lista para despliegue en plan Blaze de Firebase.
            </p>
          </div>

          {/* Formulario */}
          <form onSubmit={handleCreateExpediente} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase">
                Correo Clínico de Expediente
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="ejemplo@correo.com"
                className="w-full bg-[#F7F0F6] border border-pink-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#72C7CF] text-black font-semibold placeholder-gray-400"
              />
              <span className="text-[10px] text-gray-400 font-medium">Sus datos están encriptados y protegidos por leyes de salud digital.</span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700 uppercase">
                ¿Cómo te has sentido en las últimas 48 horas?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'calm', label: 'Tranquila / Estable' },
                  { value: 'anxious', label: 'Ansiosa / Con Rumia' },
                  { value: 'sad', label: 'Triste / Desanimada' },
                  { value: 'stressed', label: 'Abrumada / Con Carga' }
                ].map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setInitialMood(m.value)}
                    className={`p-3 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer ${
                      initialMood === m.value
                        ? 'border-[#72C7CF] bg-[#eefafb]'
                        : 'border-pink-50 bg-[#F7F0F6]/30 hover:border-[#72C7CF]/40'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isRegistering}
              className="w-full py-3.5 bg-[#72C7CF] hover:bg-[#5bb2ba] text-black font-extrabold rounded-xl text-sm transition-colors shadow-lg active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isRegistering ? (
                <span className="h-4 w-4 border-2 border-black border-t-transparent animate-spin rounded-full" />
              ) : (
                <>
                  <Lock className="h-4 w-4" /> Crear Expediente y Suscribirse
                </>
              )}
            </button>
          </form>

          <div className="text-center">
            <p className="text-[10px] text-gray-400">
              Al continuar, confirmas el acceso a la plataforma M.A.P.A.™ Care de salud digital femenina bajo suscripción activa.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // 2. Panel de Administración Independiente (Neon Dark Mode)
  if (adminMode) {
    return (
      <div className="min-h-screen bg-black">
        {/* Barra superior de escape de administración */}
        <div className="bg-neutral-900 border-b border-neutral-800 px-4 py-3 flex justify-between items-center text-white">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00F0FF] animate-pulse" />
            <span className="text-gray-400">ADMINISTRADOR AUTORIZADO</span>
          </div>
          <button
            onClick={() => {
              stopAllVoices();
              setAdminMode(false);
            }}
            className="bg-[#FF007F] hover:bg-[#d10068] text-black font-mono font-extrabold px-3 py-1.5 rounded text-xs transition-colors cursor-pointer shadow-[0_0_10px_rgba(255,0,127,0.3)]"
          >
            VOLVER AL PORTAL DE PACIENTES
          </button>
        </div>
        
        <AdminDashboard />
      </div>
    );
  }

  // Determine if forced clinical evaluation is active and blocking navigation
  // It blocks if evaluationsCount is 0, or if lastEvaluationDate is null, or if 3 days passed.
  const isEvaluationForced = !userProgress.lastEvaluationDate || 
    (Date.now() - new Date(userProgress.lastEvaluationDate).getTime()) >= 3 * 24 * 60 * 60 * 1000;

  // 3. Interfaz de Pacientes (PWA Soft Theme #F7F0F6 y #F5C4DD, botones turquesa #72C7CF)
  return (
    <div className="min-h-screen bg-[#F7F0F6] text-[#141414] flex flex-col justify-between select-none font-sans">
      
      {/* Navegación Principal */}
      <header className="bg-white/80 border-b border-[#F5C4DD] backdrop-blur-md sticky top-0 z-30 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#72C7CF] flex items-center justify-center text-white font-bold text-xl shadow-sm">
              M
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-[#141414] tracking-tight leading-none">M.A.P.A.™ <span className="text-[#72C7CF]">Care</span></h1>
                <span className="text-[10px] bg-[#DC6A9F]/20 text-[#DC6A9F] px-2 py-0.5 rounded-full font-bold">
                  Suscripción Activa
                </span>
              </div>
              <p className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase mt-1">Ecosistema Clínico Femenino</p>
            </div>
          </div>

          {/* Información y Toggles */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {/* Detalles de Suscripción Premium */}
            <div className="hidden md:flex flex-col text-right text-xs text-gray-500 mr-2">
              <span className="font-bold text-[#141414] flex items-center gap-1 justify-end">
                <Calendar className="h-3.5 w-3.5 text-[#72C7CF]" /> Premium ($24.99/mes)
              </span>
              <span>Renovación: {userProgress.renewalDate}</span>
            </div>

            {/* Portal de Administración de Neón */}
            <button
              onClick={() => {
                stopAllVoices();
                setAdminMode(true);
              }}
              className="px-3.5 py-2 bg-black text-[#00F0FF] border border-[#00F0FF] hover:bg-[#00F0FF]/10 rounded-xl text-xs font-mono font-bold transition-all shadow-[0_0_10px_rgba(0,240,255,0.1)] cursor-pointer"
              title="Abrir Dashboard Administrativo en Modo Neón Oscuro"
            >
              ADMIN PORTAL
            </button>

            {/* Salir */}
            <button
              onClick={handleSignOut}
              className="p-2 border border-[#F5C4DD] hover:bg-[#F5C4DD]/10 rounded-xl text-gray-400 hover:text-black transition-colors cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-6">
        
        {/* Evaluador clínico obligatorio */}
        <ClinicalEvaluator
          userProgress={userProgress}
          onEvaluationCompleted={handleEvaluationCompleted}
        />

        {/* Bloqueador de navegación clínico si la evaluación es obligatoria y forzada */}
        {isEvaluationForced ? (
          <div className="bg-white border border-[#F5C4DD] rounded-3xl p-12 text-center max-w-3xl mx-auto my-12 shadow-sm space-y-4">
            <ShieldAlert className="h-16 w-16 text-[#DC6A9F] mx-auto animate-bounce" />
            <h3 className="text-xl font-extrabold text-[#141414]">Navegación Restringida Temporalmente</h3>
            <p className="text-sm text-gray-600 max-w-lg mx-auto">
              Para garantizar tu contención emocional y seguimiento terapéutico seguro, es obligatorio completar el cuestionario clínico estandarizado de 5 preguntas arriba antes de poder continuar en la plataforma.
            </p>
            <p className="text-xs text-[#DC6A9F] font-bold">Estableciendo línea base de contención...</p>
          </div>
        ) : (
          /* Navegación por Pestañas del Paciente */
          <div className="space-y-6">
            <div className="flex justify-center border-b border-[#F5C4DD] max-w-xl mx-auto">
              <button
                onClick={() => { stopAllVoices(); setActiveTab('chat'); }}
                className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'chat'
                    ? 'border-[#72C7CF] text-[#141414] font-extrabold'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                <MessageSquare className="h-4 w-4" /> Sala de Contención Clara
              </button>
              <button
                onClick={() => { stopAllVoices(); setActiveTab('cbt'); }}
                className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'cbt'
                    ? 'border-[#72C7CF] text-[#141414] font-extrabold'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                <Award className="h-4 w-4" /> Terapia CBT Diaria
              </button>
              <button
                onClick={() => { stopAllVoices(); setActiveTab('journal'); }}
                className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'journal'
                    ? 'border-[#72C7CF] text-[#141414] font-extrabold'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                <BookHeart className="h-4 w-4" /> Diario de Gratitud
              </button>
            </div>

            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'chat' ? (
                <ClaraChat userProgress={userProgress} />
              ) : activeTab === 'cbt' ? (
                <CBTChallenges userProgress={userProgress} />
              ) : (
                <GratitudeJournal userProgress={userProgress} />
              )}
            </motion.div>
          </div>
        )}
      </main>

      {/* Botón de Pánico S.O.S. Flotante Global (Vibrante Magenta, accesible en todo momento para pacientes) */}
      <SOSComponent />

      {/* Pie de página */}
      <footer className="bg-white border-t border-[#F5C4DD] py-6 px-4 text-center text-xs text-gray-500 font-medium font-sans animate-fade-in">
        <div className="max-w-7xl mx-auto space-y-2">
          <p>© 2026 M.A.P.A.™ Care. Todos los derechos reservados. Tecnología Clínicamente Validada.</p>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Ecosistema Seguro de Terapia Cognitivo-Conductual • Diseñado por y para Mujeres</p>
        </div>
      </footer>

    </div>
  );
}
