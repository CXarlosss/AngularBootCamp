import { PrismaClient } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import PracticeClient from "./PracticeClient";

const prisma = new PrismaClient();

export default async function PracticePage({ params }: { params: { id: string } }) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const interviewSet = await prisma.interviewSet.findUnique({
    where: {
      id: params.id,
      userId: userId, // Ensure it belongs to the user
    },
    include: {
      questions: {
        include: {
          answer: true // check if already answered
        }
      }
    }
  });

  if (!interviewSet) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-xl text-slate-400">Sesión de entrevista no encontrada.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="p-4 border-b border-slate-800 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-serif text-emerald-400 font-bold">InterviewOS</h1>
          <p className="text-sm text-slate-400">Modo Práctica: {interviewSet.jobTitle}</p>
        </div>
      </header>
      
      <main className="flex-grow flex p-6 items-start justify-center">
        <PracticeClient questions={interviewSet.questions} interviewSetId={interviewSet.id} />
      </main>
    </div>
  );
}
