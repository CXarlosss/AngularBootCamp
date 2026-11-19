import { PrismaClient } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

const prisma = new PrismaClient();

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const interviewSets = await prisma.interviewSet.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col p-8 items-center">
      <div className="max-w-4xl w-full">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-4xl font-serif font-bold text-emerald-400 mb-2">Tu Dashboard</h1>
            <p className="text-slate-400">Revisa el progreso de tus entrevistas simuladas.</p>
          </div>
          <Link href="/dashboard/study-plan" className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            Mi Plan de Estudio
          </Link>
        </div>

        {interviewSets.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl text-center shadow-xl">
            <p className="text-slate-400 mb-4">Aún no has completado ninguna sesión de práctica.</p>
            <Link href="/onboarding" className="inline-block bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 px-6 rounded-lg transition">
              Iniciar Práctica
            </Link>
          </div>
        ) : (
          <div className="grid gap-6">
            {interviewSets.map(set => {
              const totalQuestions = set.questions.length;
              const answeredQuestions = set.questions.filter(q => q.answer).length;
              
              // Calculate average score
              let totalScore = 0;
              let scoredAnswers = 0;
              set.questions.forEach(q => {
                if (q.answer?.feedback) {
                  totalScore += (q.answer.feedback.scoreStar + q.answer.feedback.scoreClarity) / 2;
                  scoredAnswers++;
                }
              });
              const avgScore = scoredAnswers > 0 ? (totalScore / scoredAnswers).toFixed(1) : "N/A";

              return (
                <Link href={`/dashboard/${set.id}`} key={set.id} className="block group">
                  <div className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 p-6 rounded-xl shadow-lg transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">{set.jobTitle}</h2>
                        <p className="text-slate-500 text-sm">{set.company} • {new Date(set.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <span className="block text-2xl font-bold text-slate-100">{avgScore} <span className="text-sm text-slate-500">/ 10</span></span>
                        <span className="text-xs text-slate-400">Puntaje Promedio</span>
                      </div>
                    </div>
                    
                    <div className="w-full bg-slate-950 rounded-full h-2.5 mb-1 overflow-hidden border border-slate-800">
                      <div className="bg-emerald-500 h-2.5 rounded-full transition-all" style={{ width: `${(answeredQuestions / totalQuestions) * 100}%` }}></div>
                    </div>
                    <p className="text-xs text-slate-400 text-right">{answeredQuestions} de {totalQuestions} preguntas respondidas</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
