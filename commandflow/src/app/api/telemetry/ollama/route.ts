import { NextResponse } from 'next/server';
import os from 'os';

export async function GET() {
  try {
    // 1. CPU & Memory Telemetry
    const cpuCount = os.cpus().length;
    const loadAvg = os.loadavg()[0]; // 1-minute load average
    const cpuLoadPercent = Math.min(100, Math.round((loadAvg / cpuCount) * 100));
    
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memUsedPercent = Math.round(((totalMem - freeMem) / totalMem) * 100);

    // 2. Ollama Status Ping
    let ollamaStatus = 'offline';
    try {
      // Puerto nativo de Ollama local
      const res = await fetch('http://localhost:11434/api/tags', { 
        signal: AbortSignal.timeout(1000),
        cache: 'no-store' 
      });
      if (res.ok) {
        ollamaStatus = 'online';
      }
    } catch (error) {
      // Silenciar error si Ollama está apagado
      ollamaStatus = 'offline';
    }

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      ollamaStatus,
      cpuLoad: cpuLoadPercent,
      memoryUsage: memUsedPercent,
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to gather telemetry" }, { status: 500 });
  }
}
