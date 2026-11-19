"use client";

import { useState, useRef } from "react";
import { processOnboarding } from "@/app/actions/parseCv";

export default function OnboardingForm() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDesc, setJobDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; message?: string; error?: string; cvTextPreview?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === "application/pdf") {
      setFile(selectedFile);
      setResult(null);
    } else {
      setResult({ error: "Por favor, selecciona un archivo PDF válido." });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !jobDesc) {
      setResult({ error: "Debes subir tu CV y pegar la oferta de trabajo." });
      return;
    }

    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("cv", file);
    formData.append("jobDesc", jobDesc);

    try {
      const response = await processOnboarding(formData);
      if (response.success && response.interviewSetId) {
        // Redirigir a la sesión de práctica
        window.location.href = `/practice/${response.interviewSetId}`;
      } else {
        setResult(response);
      }
    } catch (err) {
      setResult({ error: "Ocurrió un error inesperado al contactar con el servidor." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-slate-900 p-8 rounded-xl border border-slate-800 shadow-xl">
      {/* CV Upload */}
      <div>
        <label className="block text-sm font-medium mb-2 text-slate-300">Curriculum Vitae (PDF)</label>
        <div 
          className={`border-2 border-dashed ${file ? 'border-emerald-500 bg-emerald-900/10' : 'border-slate-700 hover:bg-slate-800/50'} rounded-lg p-10 flex flex-col items-center justify-center transition cursor-pointer`}
          onClick={() => fileInputRef.current?.click()}
        >
          {file ? (
            <>
              <svg className="w-10 h-10 text-emerald-500 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-emerald-400 font-medium">{file.name}</p>
              <p className="text-emerald-500/70 text-sm mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </>
          ) : (
            <>
              <svg className="w-10 h-10 text-slate-500 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <p className="text-slate-300 font-medium">Haz clic para subir tu CV</p>
              <p className="text-slate-500 text-sm mt-1">Solo formato PDF (Max. 5MB)</p>
            </>
          )}
          <input 
            type="file" 
            accept="application/pdf" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* Job Description */}
      <div>
        <label htmlFor="jobDesc" className="block text-sm font-medium mb-2 text-slate-300">
          Oferta de Trabajo (Job Description)
        </label>
        <textarea
          id="jobDesc"
          rows={6}
          value={jobDesc}
          onChange={(e) => setJobDesc(e.target.value)}
          className="w-full bg-slate-950 border border-slate-700 rounded-lg p-4 text-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition resize-none placeholder-slate-600"
          placeholder="Pega aquí los requisitos y responsabilidades del puesto..."
        ></textarea>
      </div>

      {/* Mensajes de Resultado */}
      {result?.error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg text-sm">
          {result.error}
        </div>
      )}
      
      {result?.success && (
        <div className="bg-emerald-500/10 border border-emerald-500/50 text-emerald-400 p-4 rounded-lg text-sm">
          <strong>{result.message}</strong>
          <p className="mt-2 text-slate-400 text-xs italic">Vista previa extraída: {result.cvTextPreview}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !file || !jobDesc}
        className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-bold py-3 px-4 rounded-lg transition-colors flex justify-center items-center gap-2"
      >
        {loading ? "Procesando documento..." : "Generar Banco de Preguntas"}
        {!loading && (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        )}
      </button>
    </form>
  );
}
