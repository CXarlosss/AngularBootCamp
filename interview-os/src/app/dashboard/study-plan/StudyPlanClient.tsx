"use client";

import { useState } from "react";
import { generateStudyPlan } from "@/app/actions/generateStudyPlan";
import { useRouter } from "next/navigation";

export default function StudyPlanClient() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await generateStudyPlan();
      if (res?.error) {
        setError(res.error);
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setError("Error de red o de servidor al generar el plan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 p-10 rounded-xl shadow-xl text-center">
      <h2 className="text-2xl font-serif text-slate-100 mb-4">No tienes un Plan de Estudio activo</h2>
      <p className="text-slate-400 mb-8 max-w-lg mx-auto">
        Podemos analizar todas tus respuestas y el feedback que has recibido para construir una ruta de 7 días enfocada exactamente en tus puntos débiles.
      </p>

      {error && (
        <div className="bg-red-500/10 text-red-400 p-4 rounded-lg mb-6 max-w-md mx-auto">
          {error}
        </div>
      )}

      <button
        onClick={handleGenerate}
        disabled={loading}
        className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-slate-950 font-bold py-3 px-8 rounded-lg transition-colors flex items-center justify-center gap-2 mx-auto"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
            Generando plan con IA...
          </>
        ) : (
          "Generar Plan de 7 Días"
        )}
      </button>
    </div>
  );
}
