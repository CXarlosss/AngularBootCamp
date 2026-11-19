import { PrismaClient } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import StudyPlanClient from "./StudyPlanClient";

const prisma = new PrismaClient();

export default async function StudyPlanPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const latestPlan = await prisma.studyPlan.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col p-8 items-center">
      <div className="max-w-4xl w-full">
        <Link href="/dashboard" className="text-emerald-500 hover:text-emerald-400 text-sm mb-6 inline-flex items-center gap-2">
          &larr; Volver al Dashboard
        </Link>
        
        <h1 className="text-4xl font-serif font-bold text-slate-100 mb-2">Tu Plan de Estudio</h1>
        
        {!latestPlan ? (
          <div className="mt-8">
            <StudyPlanClient />
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-xl">
              <h2 className="text-emerald-400 font-bold mb-2">Resumen de la Estrategia</h2>
              <p className="text-emerald-100/80 leading-relaxed">
                {JSON.parse(latestPlan.content).overview}
              </p>
            </div>
            
            <div className="grid gap-6">
              {JSON.parse(latestPlan.content).days.map((dayPlan: any) => (
                <div key={dayPlan.day} className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-slate-700 group-hover:bg-emerald-500 transition-colors"></div>
                  <div className="flex items-center gap-4 mb-4">
                    <span className="bg-slate-800 text-slate-300 font-bold px-3 py-1 rounded-lg text-sm">Día {dayPlan.day}</span>
                    <h3 className="text-xl font-bold text-slate-200">{dayPlan.title}</h3>
                  </div>
                  
                  <p className="text-slate-400 mb-6 italic">{dayPlan.objective}</p>
                  
                  <div>
                    <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3">Ejercicios Prácticos</h4>
                    <ul className="space-y-3">
                      {dayPlan.exercises.map((ex: string, idx: number) => (
                        <li key={idx} className="flex gap-3 text-slate-300 items-start">
                          <span className="text-emerald-500 mt-1">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                          <span className="leading-relaxed">{ex}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center pt-8">
               <p className="text-slate-500 text-sm mb-4">Plan generado el {new Date(latestPlan.createdAt).toLocaleDateString()}</p>
               <StudyPlanClient /> {/* Reutilizado para poder re-generar */}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
