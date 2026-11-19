"use client";

import { useState } from "react";
import { submitAnswer } from "@/app/actions/saveAnswer";

export default function PracticeClient({ questions, interviewSetId }: { questions: any[], interviewSetId: string }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [loading, setLoading] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  // Filtrar preguntas que ya fueron respondidas
  const unansweredQuestions = questions.filter(q => !q.answer);

  if (unansweredQuestions.length === 0 || isFinished) {
    return (
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl p-8 text-center shadow-xl">
        <h2 className="text-2xl font-serif text-emerald-400 font-bold mb-4">¡Entrevista Completada!</h2>
        <p className="text-slate-400 mb-8">Has respondido a todas las preguntas de esta sesión. Pronto podrás revisar el feedback detallado.</p>
        <button 
          onClick={() => window.location.href = "/dashboard"} 
          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 px-6 rounded-lg transition"
        >
          Ver Dashboard
        </button>
      </div>
    );
  }

  const currentQuestion = unansweredQuestions[currentIndex];

  const handleNext = async () => {
    if (!answerText.trim()) return;
    
    setLoading(true);
    try {
      await submitAnswer({
        questionId: currentQuestion.id,
        text: answerText
      });
      
      setAnswerText("");
      
      if (currentIndex < unansweredQuestions.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setIsFinished(true);
      }
    } catch (err) {
      console.error(err);
      alert("Error al guardar respuesta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-3xl flex flex-col gap-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full">
            Pregunta {currentIndex + 1} de {unansweredQuestions.length}
          </span>
          <span className="text-xs text-slate-500 bg-slate-800 px-3 py-1 rounded-full">
            {currentQuestion.category} • {currentQuestion.difficulty}
          </span>
        </div>
        
        <h2 className="text-2xl font-serif text-slate-100 mb-8 leading-relaxed">
          {currentQuestion.text}
        </h2>
        
        <div className="space-y-4">
          <div className="flex justify-between items-end mb-2">
            <label className="block text-sm font-medium text-slate-400">Tu Respuesta</label>
            <button 
              onClick={() => setIsRecording(!isRecording)}
              className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${
                isRecording 
                  ? "bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse" 
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
              }`}
            >
              {isRecording ? (
                <><span className="w-2 h-2 rounded-full bg-red-500"></span> Grabando Audio...</>
              ) : (
                <><span className="w-2 h-2 rounded-full bg-slate-400"></span> Grabar Audio</>
              )}
            </button>
          </div>
          <textarea 
            rows={8}
            value={answerText}
            onChange={e => setAnswerText(e.target.value)}
            disabled={isRecording}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg p-4 text-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition resize-none placeholder-slate-700 disabled:opacity-50"
            placeholder={isRecording ? "Transcribiendo audio en tiempo real... (Simulado)" : "Redacta tu respuesta usando la estructura STAR (Situación, Tarea, Acción, Resultado)..."}
          />
        </div>
      </div>
      
      <div className="flex justify-between items-center">
        <button 
          onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0 || loading}
          className="text-slate-400 hover:text-slate-200 disabled:opacity-50 transition"
        >
          Anterior
        </button>
        <button
          onClick={handleNext}
          disabled={!answerText.trim() || loading}
          className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-bold py-3 px-8 rounded-lg transition-colors"
        >
          {loading ? "Guardando..." : (currentIndex === unansweredQuestions.length - 1 ? "Finalizar" : "Siguiente Pregunta")}
        </button>
      </div>
    </div>
  );
}
