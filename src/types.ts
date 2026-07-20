// TypeScript definitions for M.A.P.A.™ Care

export interface UserProgress {
  uid: string;
  email: string | null;
  subscriptionActive: boolean;
  accessLevel: 'premium' | 'free';
  renewalDate: string;
  mood: string;
  joinedAt: string;
  lastEvaluationDate: string | null;
  evaluationsCount: number;
}

export interface ClinicalEvaluation {
  id?: string;
  userId: string;
  date: string;
  // 5 preguntas puntuadas de 1 (nunca) a 5 (siempre)
  answers: {
    question1: number; // Sobrecarga mental: ¿Te sientes superada por tus responsabilidades diarias?
    question2: number; // Rumiación: ¿Le das vueltas obsesivas a pensamientos negativos?
    question3: number; // Síntomas físicos: ¿Sientes tensión, dolores de cabeza o insomnio?
    question4: number; // Contención emocional: ¿Sientes falta de apoyo o soledad?
    question5: number; // Nivel de ansiedad: ¿Te has sentido nerviosa, ansiosa o al límite?
  };
  totalScore: number; // Max 25
  interpretation: string; // Diagnóstico preliminar de contención
}

export interface CBTTask {
  id: string;
  title: string;
  description: string;
  category: 'Reencuadre Cognitivo' | 'Activación Conductual' | 'Mindfulness' | 'Autocuidado';
  completed: boolean;
  completedAt: string | null;
  clinicalNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  audioUrl?: string | null; // Guardará el base64 de ElevenLabs o nulo
}

export interface DailyJournalEntry {
  id: string;
  userId: string;
  note: string;
  photoUrl: string | null; // Guardará el base64 de la imagen capturada por la cámara o nulo
  createdAt: string; // ISO String
}

