import { PrismaClient } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function DashboardDetailPage({ params }: { params: { id: string } }) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const interviewSet = await prisma.interviewSet.findUnique({
    where: {
      id: params.id,
      userId: userId,
    },
    include: {
      questions: {
        include: {
          answer: {
            include: { feedback: true }
          }
        }
      }
    }
  });

  if (!interviewSet) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-xl text-slate-400">Resultados no encontrados.</p>
      </div>
    );
  }

  const answeredQuestions = interviewSet.questions.filter(q => q.answer && q.answer.feedback);
  
  let avgStar = 0, avgClarity = 0;
  if (answeredQuestions.length > 0) {
    avgStar = answeredQuestions.reduce((acc, q) => acc + (q.answer?.feedback?.scoreStar || 0), 0) / answeredQuestions.length;
    avgClarity = answeredQuestions.reduce((acc, q) => acc + (q.answer?.feedback?.scoreClarity || 0), 0) / answeredQuestions.length;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col p-8 items-center">
      <div className="max-w-4xl w-full">
        <Link href="/dashboard" className="text-emerald-500 hover:text-emerald-400 text-sm mb-6 inline-flex items-center gap-2">
          &larr; Volver al Dashboard
        </Link>
        
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-slate-100">{interviewSet.jobTitle}</h1>
            <p className="text-slate-400">{interviewSet.company}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg text-center">
            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Score Global</p>
            <p className="text-2xl font-bold text-emerald-400">{((avgStar + avgClarity) / 2).toFixed(1)}</p>
          </div>
        </div>

        {/* Visualización de Métricas (Gráficos Base) */}
        <div className="grid grid-cols-2 gap-6 mb-10">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-4">Estructura STAR</h3>
            <div className="flex items-end gap-4">
              <span className="text-4xl font-bold text-slate-100">{avgStar.toFixed(1)}</span>
              <span className="text-slate-500 mb-1">/ 10</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 mt-4 border border-slate-800">
              <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${(avgStar / 10) * 100}%` }}></div>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-4">Claridad y Concisión</h3>
            <div className="flex items-end gap-4">
              <span className="text-4xl font-bold text-slate-100">{avgClarity.toFixed(1)}</span>
              <span className="text-slate-500 mb-1">/ 10</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 mt-4 border border-slate-800">
              <div className="bg-purple-500 h-2 rounded-full transition-all" style={{ width: `${(avgClarity / 10) * 100}%` }}></div>
            </div>
          </div>
        </div>

        <h2 className="text-xl font-bold text-slate-200 mb-6">Feedback por Pregunta</h2>
        <div className="space-y-6">
          {interviewSet.questions.map((q, idx) => {
            const feedback = q.answer?.feedback;
            return (
              <div key={q.id} className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
                <div className="mb-4">
                  <span className="text-xs font-bold text-slate-500 uppercase mr-3">Pregunta {idx + 1}</span>
                  <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded">{q.category}</span>
                </div>
                <h3 className="text-lg font-serif text-slate-100 mb-4">{q.text}</h3>
                
                {q.answer ? (
                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg mb-4 text-slate-300 text-sm italic border-l-4 border-l-slate-700">
                    "{q.answer.text}"
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm italic mb-4">No respondida.</p>
                )}

                {feedback && (
                  <div className="mt-4 pt-4 border-t border-slate-800">
                    <div className="flex gap-4 mb-3">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-400">STAR:</span>
                        <span className={`text-sm font-bold ${feedback.scoreStar >= 7 ? 'text-emerald-400' : 'text-amber-400'}`}>{feedback.scoreStar}/10</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-400">Claridad:</span>
                        <span className={`text-sm font-bold ${feedback.scoreClarity >= 7 ? 'text-emerald-400' : 'text-amber-400'}`}>{feedback.scoreClarity}/10</span>
                      </div>
                    </div>
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 text-emerald-100/90 text-sm">
                      <p className="font-bold text-emerald-400 mb-1">Feedback de la IA:</p>
                      <p>{feedback.suggestions}</p>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {feedback.tags.split(",").map(tag => (
                        <span key={tag} className="text-[10px] uppercase font-bold text-slate-400 bg-slate-800 px-2 py-1 rounded-full border border-slate-700">
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
