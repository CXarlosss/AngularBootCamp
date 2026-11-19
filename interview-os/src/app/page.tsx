import { SignInButton, SignUpButton, Show, UserButton } from '@clerk/nextjs'
import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="p-6 flex justify-between items-center border-b border-slate-800">
        <h1 className="text-2xl font-serif text-emerald-400 font-bold">InterviewOS</h1>
        <div className="flex gap-4">
          <Show when="signed-out">
            <SignInButton forceRedirectUrl="/onboarding">
              <button className="text-sm font-medium text-slate-300 hover:text-white transition">Sign In</button>
            </SignInButton>
            <SignUpButton forceRedirectUrl="/onboarding">
              <button className="text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-4 py-2 rounded-md transition">
                Sign Up
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <UserButton afterSignOutUrl="/" />
          </Show>
        </div>
      </header>
      <main className="flex-grow flex flex-col items-center justify-center p-8">
        <div className="max-w-2xl text-center">
          <h2 className="text-5xl font-serif font-bold mb-6">Domina tu próxima entrevista con IA</h2>
          <p className="text-lg text-slate-400 mb-10">Sube tu CV, pega la oferta de trabajo y practica en un entorno real con feedback accionable estructurado (STAR).</p>
          <Show when="signed-in">
            <Link href="/onboarding" className="inline-block bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-3 px-8 rounded-lg transition-transform hover:scale-105">
              Comenzar Práctica
            </Link>
          </Show>
          <Show when="signed-out">
            <p className="text-sm text-slate-500">Inicia sesión para comenzar.</p>
          </Show>
        </div>
      </main>
    </div>
  );
}
