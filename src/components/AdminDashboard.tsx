import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs, addDoc, doc, deleteDoc, query, orderBy, limit } from 'firebase/firestore';
import { ClinicalEvaluation, CBTTask } from '../types';
import { ShieldCheck, Users, TrendingUp, HeartHandshake, Database, Trash2, Plus, Sparkles, RefreshCw } from 'lucide-react';

export default function AdminDashboard() {
  const [evaluations, setEvaluations] = useState<ClinicalEvaluation[]>([]);
  const [cbtLogs, setCbtLogs] = useState<any[]>([]);
  const [totalSubscribers, setTotalSubscribers] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const fetchAdminData = async () => {
    setIsRefreshing(true);
    try {
      // 1. Obtener evaluaciones de Firestore
      const evalSnap = await getDocs(query(collection(db, 'clinical_evaluations'), orderBy('date', 'desc'), limit(15)));
      const evals: ClinicalEvaluation[] = [];
      evalSnap.forEach((doc) => {
        const d = doc.data();
        evals.push({
          id: doc.id,
          userId: d.userId,
          date: d.date,
          answers: d.answers,
          totalScore: d.totalScore,
          interpretation: d.interpretation
        });
      });
      setEvaluations(evals);

      // 2. Obtener retos CBT completados
      const cbtSnap = await getDocs(query(collection(db, 'tasks_cbt'), orderBy('completedAt', 'desc'), limit(15)));
      const cbt: any[] = [];
      cbtSnap.forEach((doc) => {
        const d = doc.data();
        cbt.push({
          id: doc.id,
          userId: d.userId,
          challengeId: d.challengeId,
          completedAt: d.completedAt,
          clinicalNote: d.clinicalNote
        });
      });
      setCbtLogs(cbt);

      // 3. Obtener suscriptores (simulado basado en usuarios de Firebase o recuento)
      const usersSnap = await getDocs(collection(db, 'users'));
      setTotalSubscribers(usersSnap.size || 1); // Al menos el usuario activo
    } catch (err) {
      console.error("Error al cargar datos en el panel de administración:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // Función para poblar la base de datos con datos de testeo clínico para que se vea activo
  const seedMockClinicalData = async () => {
    setIsSeeding(true);
    try {
      const mockEvaluations = [
        {
          userId: 'usr_simulation_1',
          date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          answers: { question1: 4, question2: 5, question3: 3, question4: 5, question5: 4 },
          totalScore: 21,
          interpretation: "Sobrecarga Severa / Requiere Atención Prioritaria: Niveles alarmantes de rumiación y falta de soporte emocional."
        },
        {
          userId: 'usr_simulation_2',
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          answers: { question1: 2, question2: 3, question3: 2, question4: 2, question5: 3 },
          totalScore: 12,
          interpretation: "Sobrecarga Moderada / Necesidad de Autocuidado: Presencia de fatiga acumulada en retos diarios de autocuidado."
        },
        {
          userId: 'usr_simulation_3',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          answers: { question1: 1, question2: 2, question3: 1, question4: 2, question5: 1 },
          totalScore: 7,
          interpretation: "Contención Básica / Estado Saludable: Óptimo balance emocional detectado en la encuesta."
        }
      ];

      const mockCBTs = [
        {
          userId: 'usr_simulation_1',
          challengeId: 'cbt_1_reencuadre',
          completedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
          clinicalNote: "Me di cuenta que mi pensamiento de que 'fallaré en todo' es destructivo. El reencuadre me ayuda a ver que tengo herramientas."
        },
        {
          userId: 'usr_simulation_2',
          challengeId: 'cbt_3_mindfulness',
          completedAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
          clinicalNote: "Hice el ejercicio 5-4-3-2-1 en la oficina. Pude calmar un ataque de pánico menor y reconectar con el presente."
        }
      ];

      // Insertar en Firestore en paralelo
      for (const ev of mockEvaluations) {
        await addDoc(collection(db, 'clinical_evaluations'), ev);
      }
      for (const cb of mockCBTs) {
        await addDoc(collection(db, 'tasks_cbt'), cb);
      }

      await fetchAdminData();
      alert("¡Base de datos Firestore poblada con perfiles clínicos simulados!");
    } catch (err) {
      console.error(err);
      alert("Error insertando datos de simulación.");
    } finally {
      setIsSeeding(false);
    }
  };

  const deleteRecord = async (collectionName: string, id: string) => {
    if (!window.confirm("¿Segura que deseas eliminar este registro clínico permanente?")) return;
    try {
      await deleteDoc(doc(db, collectionName, id));
      await fetchAdminData();
    } catch (e) {
      console.error(e);
    }
  };

  // Calcular métricas
  const totalEvals = evaluations.length;
  const severeCases = evaluations.filter(e => e.totalScore >= 18).length;
  const moderateCases = evaluations.filter(e => e.totalScore >= 11 && e.totalScore <= 17).length;
  const healthyCases = evaluations.filter(e => e.totalScore <= 10).length;

  return (
    <div className="min-h-screen bg-[#000000] text-white font-mono p-4 md:p-8 space-y-8 select-none relative overflow-hidden">
      
      {/* Efecto de resplandor neón decorativo */}
      <div className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full bg-[#00F0FF]/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 h-[500px] w-[500px] rounded-full bg-[#FF007F]/5 blur-[150px] pointer-events-none" />

      {/* Cabecera del Panel */}
      <div className="border-2 border-[#00F0FF] rounded-2xl bg-black/80 p-6 flex flex-col md:flex-row justify-between items-center gap-6 shadow-[0_0_20px_rgba(0,240,255,0.15)] relative">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 bg-[#FF007F]/10 rounded-xl flex items-center justify-center border border-[#FF007F] shadow-[0_0_10px_rgba(255,0,127,0.3)] text-[#FF007F]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl md:text-3xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] to-[#FF007F]">
              M.A.P.A.™ CLINICAL ADMIN
            </h2>
            <p className="text-xs text-[#00F0FF]/80 mt-1 uppercase tracking-widest">
              Panel Clínico de Supervisión Femenina • Modo Neón Oscuro Activo
            </p>
          </div>
        </div>

        {/* Acciones de administración */}
        <div className="flex gap-3 w-full md:w-auto">
          <button
            onClick={fetchAdminData}
            disabled={isRefreshing}
            className="flex-1 md:flex-none border border-[#00F0FF] text-[#00F0FF] hover:bg-[#00F0FF]/15 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_10px_rgba(0,240,255,0.1)] active:scale-95"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            REFRESCAR
          </button>
          <button
            onClick={seedMockClinicalData}
            disabled={isSeeding}
            className="flex-1 md:flex-none bg-gradient-to-r from-[#FF007F] to-[#00F0FF] hover:from-[#d10068] hover:to-[#00c5d1] text-black font-extrabold px-4 py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(255,0,127,0.3)] active:scale-95"
          >
            <Plus className="h-4 w-4" />
            POBLAR FIRESTORE (TEST)
          </button>
        </div>
      </div>

      {/* Grid de Métricas de Suscripción y Salud */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Widget 1: Suscripciones */}
        <div className="border border-[#00F0FF] rounded-2xl p-5 bg-black/60 shadow-[0_0_15px_rgba(0,240,255,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start text-gray-400">
            <span className="text-xs uppercase font-bold tracking-widest">Suscripción Premium</span>
            <Users className="h-5 w-5 text-[#00F0FF]" />
          </div>
          <div className="my-3">
            <p className="text-3xl font-extrabold text-[#00F0FF] glow-text">{totalSubscribers} Activas</p>
            <p className="text-[10px] text-gray-400 mt-1 uppercase">Facturación Mensual Activa: ${(totalSubscribers * 24.99).toFixed(2)}</p>
          </div>
          <div className="text-[10px] text-[#00F0FF]/70 border-t border-[#00F0FF]/20 pt-2 font-bold">
            PROGRESO SÓLIDO • PLAN BLAZE
          </div>
        </div>

        {/* Widget 2: Evaluaciones Totales */}
        <div className="border border-[#FF007F] rounded-2xl p-5 bg-black/60 shadow-[0_0_15px_rgba(255,0,127,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start text-gray-400">
            <span className="text-xs uppercase font-bold tracking-widest">Evaluaciones Realizadas</span>
            <Database className="h-5 w-5 text-[#FF007F]" />
          </div>
          <div className="my-3">
            <p className="text-3xl font-extrabold text-[#FF007F]">{totalEvals} Totales</p>
            <p className="text-[10px] text-gray-400 mt-1 uppercase">Registradas en Firestore</p>
          </div>
          <div className="text-[10px] text-[#FF007F]/70 border-t border-[#FF007F]/20 pt-2 font-bold">
            HISTORIAL CLÍNICO ACTUALIZADO
          </div>
        </div>

        {/* Widget 3: Tasa de Retos CBT */}
        <div className="border border-[#00F0FF] rounded-2xl p-5 bg-black/60 shadow-[0_0_15px_rgba(0,240,255,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start text-gray-400">
            <span className="text-xs uppercase font-bold tracking-widest">Desafíos CBT Hechos</span>
            <TrendingUp className="h-5 w-5 text-[#00F0FF]" />
          </div>
          <div className="my-3">
            <p className="text-3xl font-extrabold text-[#00F0FF]">{cbtLogs.length} Registros</p>
            <p className="text-[10px] text-gray-400 mt-1 uppercase">Terapia de autocontrol activa</p>
          </div>
          <div className="text-[10px] text-[#00F0FF]/70 border-t border-[#00F0FF]/20 pt-2 font-bold">
            TERAPIA COGNITIVO-CONDUCTUAL
          </div>
        </div>

        {/* Widget 4: Distribución de Tensión */}
        <div className="border border-[#FF007F] rounded-2xl p-5 bg-black/60 shadow-[0_0_15px_rgba(255,0,127,0.05)] flex flex-col justify-between">
          <div className="flex justify-between items-start text-gray-400">
            <span className="text-xs uppercase font-bold tracking-widest">Casos Críticos</span>
            <HeartHandshake className="h-5 w-5 text-[#FF007F]" />
          </div>
          <div className="my-3 space-y-1">
            <div className="flex justify-between text-xs font-bold text-[#FF007F]">
              <span>Severo (&gt;18):</span>
              <span>{severeCases}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-amber-500">
              <span>Moderado (11-17):</span>
              <span>{moderateCases}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-emerald-500">
              <span>Saludable (5-10):</span>
              <span>{healthyCases}</span>
            </div>
          </div>
          <div className="text-[10px] text-[#FF007F]/70 border-t border-[#FF007F]/20 pt-2 font-bold uppercase">
            Clara alerta casos críticos
          </div>
        </div>

      </div>

      {/* Tablas de Información de Firebase en Tiempo Real */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Tabla 1: Evaluaciones Clínicas en Tiempo Real */}
        <div className="border border-[#00F0FF] rounded-2xl p-6 bg-black/80 shadow-[0_0_15px_rgba(0,240,255,0.1)]">
          <h3 className="text-sm font-extrabold uppercase tracking-widest text-[#00F0FF] border-b border-[#00F0FF]/20 pb-3 mb-4 flex justify-between items-center">
            <span>HISTORIAL DE CONTROL EVALUATIVO</span>
            <span className="text-[10px] text-gray-400 font-mono">Firestore: clinical_evaluations</span>
          </h3>

          {evaluations.length === 0 ? (
            <p className="text-xs text-gray-500 italic py-8 text-center">No se han registrado evaluaciones clínicas. Use el botón 'Poblar Firestore' para ver datos inmediatos.</p>
          ) : (
            <div className="space-y-4 overflow-y-auto max-h-[400px] pr-2">
              {evaluations.map((ev) => {
                const isCritical = ev.totalScore >= 18;
                return (
                  <div key={ev.id} className={`p-4 rounded-xl border transition-all ${isCritical ? 'border-[#FF007F]/50 bg-[#FF007F]/5' : 'border-[#00F0FF]/30 bg-[#00F0FF]/2'}`}>
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <div>
                        <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded font-mono text-gray-300">
                          ID Usuaria: {ev.userId.substring(0, 12)}...
                        </span>
                        <p className="text-[10px] text-gray-500 mt-1">Fecha: {new Date(ev.date).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold font-mono px-2 py-0.5 rounded ${isCritical ? 'bg-[#FF007F] text-black' : 'bg-[#00F0FF] text-black'}`}>
                          Score: {ev.totalScore}/25
                        </span>
                        <button
                          onClick={() => deleteRecord('clinical_evaluations', ev.id!)}
                          className="text-gray-500 hover:text-[#FF007F] p-1 transition-colors"
                          title="Eliminar registro"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-gray-300 font-sans mt-2 italic leading-relaxed">
                      "{ev.interpretation}"
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tabla 2: Logs de Retos de Terapia CBT */}
        <div className="border border-[#FF007F] rounded-2xl p-6 bg-black/80 shadow-[0_0_15px_rgba(255,0,127,0.1)]">
          <h3 className="text-sm font-extrabold uppercase tracking-widest text-[#FF007F] border-b border-[#FF007F]/20 pb-3 mb-4 flex justify-between items-center">
            <span>LOGS DE TERAPIA COGNITIVA (CBT)</span>
            <span className="text-[10px] text-gray-400 font-mono">Firestore: tasks_cbt</span>
          </h3>

          {cbtLogs.length === 0 ? (
            <p className="text-xs text-gray-500 italic py-8 text-center">No hay registros de terapia CBT. Completa retos en la sección de pacientes o pobla la base de datos.</p>
          ) : (
            <div className="space-y-4 overflow-y-auto max-h-[400px] pr-2">
              {cbtLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-xl border border-[#FF007F]/20 bg-[#FF007F]/2">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div>
                      <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded font-mono text-gray-300">
                        Reto: {log.challengeId}
                      </span>
                      <p className="text-[10px] text-gray-500 mt-1">Fecha de Log: {new Date(log.completedAt).toLocaleString()}</p>
                    </div>
                    <button
                      onClick={() => deleteRecord('tasks_cbt', log.id)}
                      className="text-gray-500 hover:text-[#FF007F] p-1 transition-colors shrink-0"
                      title="Eliminar registro"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="bg-black/50 p-2.5 rounded-lg border border-[#FF007F]/10 mt-2">
                    <p className="text-[9px] font-bold text-[#FF007F]/80 uppercase">Reflexión Clínica de Usuaria:</p>
                    <p className="text-xs text-gray-300 font-sans italic mt-1 leading-relaxed">
                      "{log.clinicalNote}"
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
