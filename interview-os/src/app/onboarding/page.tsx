import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import OnboardingForm from "./OnboardingForm";

export default async function OnboardingPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col p-8 items-center">
      <div className="max-w-3xl w-full">
        <h1 className="text-4xl font-serif font-bold mb-2">Prepara tu Entrevista</h1>
        <p className="text-slate-400 mb-8">
          Sube tu CV en PDF y pega la oferta de trabajo para generar una simulación hiperrealista.
        </p>

        <OnboardingForm />
      </div>
    </div>
  );
}
