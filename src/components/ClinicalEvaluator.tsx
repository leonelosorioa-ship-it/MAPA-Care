import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { UserProgress, ClinicalEvaluation } from '../types';
import { ClipboardCheck, Sparkles, Check, AlertCircle } from 'lucide-react';

interface ClinicalEvaluatorProps {
  userProgress: UserProgress;
  onEvaluationCompleted: (updatedUser: UserProgress) => void;
}

const QUESTIONS = [
  {
    id: 'question1',
    text: 'Sobrecarga mental: ¿Te sientes superada o desbordada por tus responsabilidades diarias?',
    description: 'Evalúa tareas del hogar, laborales, cuidado familiar y ruidos mentales.',
  },
  {
    id: 'question2',
    text: 'Rumiación: ¿Le das vueltas de forma repetida u obsesiva a pensamientos de preocupación o culpa?',
    description: 'Dificultad para soltar pensamientos negativos del pasado o temores futuros.',
  },
  {
    id: 'question3',
    text: 'Síntomas físicos: ¿Sientes cansancio extremo, dolor corporal por tensión o dificultades para dormir?',
    description: 'Respuestas físicas que tu cuerpo manifiesta por estrés prolongado.',
  },
  {
    id: 'question4',
    text: 'Contención emocional: ¿Sientes una falta de apoyo, aislamiento o que estás lidiando sola con todo?',
    description: 'La sensación de no tener una red de soporte afectivo activa.',
  },
  {
    id: 'question5',
    text: 'Ansiedad general: ¿Te has sentido nerviosa, ansiosa, al límite o irritable últimamente?',
    description: 'Estados de alerta constante y tensión psicológica.',
  }
];

export default function ClinicalEvaluator({ userProgress, onEvaluationCompleted }: ClinicalEvaluatorProps) {
  const [showModal, setShowModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({
    question1: 3,
    question2: 3,
    question3: 3,
    question4: 3,
    question5: 3,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [completedReport, setCompletedReport] = useState<ClinicalEvaluation | null>(null);

  // Comprobar si corresponde forzar la evaluación periódica (3 días)
  useEffect(() => {
    if (!userProgress) return;

    if (!userProgress.lastEvaluationDate) {
      // Forzar evaluación inicial (Base de datos clínica)
      setShowModal(true);
    } else {
      const lastEvalTime = new Date(userProgress.lastEvaluationDate).getTime();
      const threeDaysInMs = 3 * 24 * 60 * 60 * 1000;
      const timeElapsed = Date.now() - lastEvalTime;

      if (timeElapsed >= threeDaysInMs) {
        setShowModal(true);
      }
    }
  }, [userProgress]);

  const handleSelectAnswer = (questionId: string, value: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleNext = () => {
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Calcular diagnóstico y guardar en Firebase
  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      const score = 
        answers.question1 + 
        answers.question2 + 
        answers.question3 + 
        answers.question4 + 
        answers.question5;
      
      let interpretation = "";
      if (score <= 10) {
        interpretation = "Contención Básica / Estado Saludable: Tu bienestar emocional es óptimo. Sigues con buen equilibrio mental. Mantén tus desafíos diarios de CBT para fortalecer este estado.";
      } else if (score <= 17) {
        interpretation = "Sobrecarga Moderada / Necesidad de Autocuidado: Estás experimentando cierta fatiga emocional acumulada. Es aconsejable que priorices pausas conscientes, límites sanos y el chat diario con Clara para ventilar.";
      } else {
        interpretation = "Sobrecarga Severa / Requiere Atención Prioritaria: Tus niveles de rumiación, tensión y ansiedad se encuentran en una zona de riesgo clínico. Te recomendamos apoyarte activamente en nuestra Mentora Clara y consultar las líneas S.O.S. de ayuda.";
      }

      const evaluationData: ClinicalEvaluation = {
        userId: userProgress.uid,
        date: new Date().toISOString(),
        answers: {
          question1: answers.question1,
          question2: answers.question2,
          question3: answers.question3,
          question4: answers.question4,
          question5: answers.question5,
        },
        totalScore: score,
        interpretation: interpretation
      };

      // Guardar en la colección 'clinical_evaluations' de Firestore
      const evalRef = await addDoc(collection(db, 'clinical_evaluations'), evaluationData);
      evaluationData.id = evalRef.id;

      // Actualizar el progreso del usuario en la colección 'users'
      const userRef = doc(db, 'users', userProgress.uid);
      const updatedData = {
        lastEvaluationDate: new Date().toISOString(),
        evaluationsCount: (userProgress.evaluationsCount || 0) + 1,
        mood: score >= 18 ? 'stressed' : score >= 11 ? 'anxious' : 'calm'
      };

      await updateDoc(userRef, updatedData);

      // Crear objeto actualizado
      const updatedUser: UserProgress = {
        ...userProgress,
        ...updatedData
      };

      setCompletedReport(evaluationData);
      setIsSaving(false);
    } catch (error) {
      console.error("Error al guardar la evaluación clínica:", error);
      setIsSaving(false);
      alert("Hubo un problema al guardar tus respuestas en la base de datos de Firebase. Por favor intenta de nuevo.");
    }
  };

  const closeReport = () => {
    if (completedReport) {
      onEvaluationCompleted(completedReport as any); // Informar al padre de la actualización
      setCompletedReport(null);
      setShowModal(false);
      setCurrentStep(0);
    }
  };

  // Fuerza la simulación temporal de transcurrir 3 días para testing
  const forceLapseSimulation = () => {
    // Ponemos una fecha de última evaluación ficticia (hace 4 días) para forzar el disparador
    const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
    const updatedUser: UserProgress = {
      ...userProgress,
      lastEvaluationDate: fourDaysAgo
    };
    onEvaluationCompleted(updatedUser);
    setShowModal(true);
  };

  if (!showModal) {
    return (
      <div className="bg-white border border-[#F5C4DD]/60 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 max-w-4xl mx-auto my-6 text-[#141414] shadow-sm font-sans">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#72C7CF]/10 rounded-2xl text-[#257279]">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div>
            <h4 className="font-extrabold text-[#141414] text-base">Control Clínico Bimensual Activo</h4>
            <p className="text-xs text-gray-500 mt-0.5">
              Próxima evaluación automática requerida en 3 días de actividad.
            </p>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowModal(true)}
            className="flex-1 sm:flex-none px-5 py-2.5 bg-[#72C7CF] text-black font-extrabold rounded-xl text-xs hover:bg-[#5bb2ba] transition-colors cursor-pointer shadow-sm"
          >
            Evaluar Ahora
          </button>
          <button
            onClick={forceLapseSimulation}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-black text-[#72C7CF] font-mono border border-[#72C7CF] rounded-xl text-[10px] hover:bg-gray-900 transition-all cursor-pointer"
            title="Simular paso de 3 días para testear el disparador clínico forzado"
          >
            Simular Trigger 3 Días
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = QUESTIONS[currentStep];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm font-sans">
        <motion.div
          id="clinical-evaluation-modal"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-2xl bg-[#F7F0F6] rounded-3xl border border-[#F5C4DD] shadow-2xl overflow-hidden text-[#141414] flex flex-col max-h-[90vh]"
        >
          {/* Cabecera del Cuestionario */}
          <div className="bg-white px-6 py-5 border-b border-[#F5C4DD]/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ClipboardCheck className="h-6 w-6 text-[#DC6A9F]" />
              <div>
                <h3 className="font-extrabold text-lg text-[#141414] tracking-tight">Cuestionario de Diagnóstico Bimensual</h3>
                <p className="text-[11px] text-gray-600 font-medium">Control obligatorio para navegación terapéutica libre</p>
              </div>
            </div>
            <span className="text-xs font-bold bg-[#DC6A9F] text-white px-3 py-1 rounded-full">
              Paso {currentStep + 1} de {QUESTIONS.length}
            </span>
          </div>

          {!completedReport ? (
            <div className="p-6 overflow-y-auto flex-1 flex flex-col">
              {/* Barra de progreso */}
              <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden mb-6">
                <div
                  className="bg-[#72C7CF] h-full transition-all duration-300"
                  style={{ width: `${((currentStep + 1) / QUESTIONS.length) * 100}%` }}
                />
              </div>

              {/* Contenido de la Pregunta */}
              <div className="flex-1 flex flex-col justify-center my-4">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <h4 className="text-lg font-bold text-[#141414] leading-snug">
                    {currentQuestion.text}
                  </h4>
                  <p className="text-xs text-gray-600 italic bg-white/50 p-3 rounded-2xl border border-[#F5C4DD]/30">
                    {currentQuestion.description}
                  </p>

                  {/* Selector de escala de Likert (1 - 5) */}
                  <div className="grid grid-cols-5 gap-3 mt-6">
                    {[1, 2, 3, 4, 5].map((val) => {
                      const labels = ['Nunca', 'Casi nunca', 'A veces', 'Frecuentemente', 'Siempre'];
                      const isSelected = answers[currentQuestion.id] === val;
                      return (
                        <button
                          key={val}
                          id={`likert-${currentQuestion.id}-${val}`}
                          onClick={() => handleSelectAnswer(currentQuestion.id, val)}
                          className={`flex flex-col items-center justify-between p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#72C7CF] bg-[#eefafb] ring-2 ring-[#72C7CF]/30 scale-105'
                              : 'border-[#F5C4DD]/30 bg-white hover:border-[#72C7CF]/50'
                          }`}
                        >
                          <span className={`text-xl font-bold ${isSelected ? 'text-[#72C7CF]' : 'text-gray-400'}`}>
                            {val}
                          </span>
                          <span className="text-[9px] text-gray-700 font-semibold text-center mt-1 leading-tight break-words">
                            {labels[val - 1]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>

              {/* Botones de navegación */}
              <div className="flex items-center justify-between pt-6 border-t border-[#F5C4DD]/30 mt-6">
                <button
                  onClick={handleBack}
                  disabled={currentStep === 0}
                  className="px-5 py-2.5 rounded-xl border border-[#F5C4DD]/40 text-gray-600 hover:bg-pink-50/20 disabled:opacity-30 transition-colors text-sm font-semibold cursor-pointer"
                >
                  Atrás
                </button>
                <button
                  onClick={handleNext}
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-[#72C7CF] hover:bg-[#5bb2ba] text-black font-bold rounded-xl transition-colors shadow-sm flex items-center gap-2 text-sm cursor-pointer"
                >
                  {isSaving ? (
                    <span className="h-4 w-4 border-2 border-black border-t-transparent animate-spin rounded-full" />
                  ) : currentStep === QUESTIONS.length - 1 ? (
                    'Finalizar y Evaluar'
                  ) : (
                    'Siguiente'
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Pantalla del Reporte Clínico Completado */
            <div className="p-6 overflow-y-auto flex-1 flex flex-col justify-between text-center space-y-6">
              <div className="flex flex-col items-center">
                <div className="h-16 w-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-4 shadow-inner">
                  <Check className="h-8 w-8 stroke-[3]" />
                </div>
                <h4 className="text-xl font-extrabold text-[#141414]">¡Evaluación Guardada en Firestore!</h4>
                <p className="text-xs text-gray-600 mt-1">Cálculos clínicos actualizados y registrados con éxito.</p>
              </div>

              {/* Tarjeta de Resultados */}
              <div className="bg-white border border-[#F5C4DD]/40 rounded-3xl p-5 text-left space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#F5C4DD]/20 pb-3">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Puntaje Total Clínico</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-[#DC6A9F]">{completedReport.totalScore}</span>
                    <span className="text-sm font-semibold text-gray-400">/ 25</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#72C7CF]">
                    <Sparkles className="h-4 w-4" />
                    <span>DIAGNÓSTICO Y CONTENCIÓN SUGERIDA</span>
                  </div>
                  <p className="text-sm text-[#141414] leading-relaxed font-medium bg-[#F7F0F6]/50 p-3 rounded-2xl border border-[#F5C4DD]/20">
                    {completedReport.interpretation}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left flex gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                <p className="text-xs text-amber-800 leading-relaxed">
                  <strong>Aviso:</strong> Esta es una herramienta clínica de apoyo y contención automatizada. Si sientes que estás en peligro inmediato o requieres ayuda profesional presencial, no dudes en pulsar el botón S.O.S. para contactar con líneas directas de emergencia.
                </p>
              </div>

              <button
                onClick={closeReport}
                className="w-full py-3 bg-[#72C7CF] hover:bg-[#5bb2ba] text-black font-bold rounded-xl transition-colors shadow-md cursor-pointer"
              >
                Desbloquear Plataforma y Continuar
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
