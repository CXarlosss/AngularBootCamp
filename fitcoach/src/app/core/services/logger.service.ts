import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

@Injectable({ providedIn: 'root' })
export class LoggerService {
  private isProd = environment.production;

  debug(context: string, message: string, ...args: unknown[]): void {
    if (!this.isProd) {
      console.debug(`[${context}] ${message}`, ...args);
    }
  }

  info(context: string, message: string, ...args: unknown[]): void {
    if (!this.isProd) {
      console.log(`[${context}] ${message}`, ...args);
    }
  }

  warn(context: string, message: string, ...args: unknown[]): void {
    if (!this.isProd) {
      console.warn(`[${context}] ${message}`, ...args);
    }
  }

  error(context: string, message: string, error?: unknown, ...args: unknown[]): void {
    // Los errores críticos siempre se reportan en consola para soporte y telemetría
    console.error(`[${context}] ${message}`, error ?? '', ...args);
  }
}

