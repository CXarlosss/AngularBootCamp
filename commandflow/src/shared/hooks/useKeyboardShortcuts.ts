"use client";

import { useEffect, useRef } from 'react';

export interface ShortcutConfig {
  key: string;
  action: (e: KeyboardEvent) => void;
  ctrlOrMeta?: boolean;
  shift?: boolean;
  allowInInput?: boolean;
  preventDefault?: boolean;
}

type ShortcutContainer = { current: ShortcutConfig[] };

/**
 * Enrutador Global de Teclado (Singleton)
 * Evita la cascada de event listeners. Centraliza la captura de eventos en un solo punto
 * y los despacha al componente adecuado usando una política LIFO (Stack Virtual).
 */
class KeyboardRouter {
  private containers: ShortcutContainer[] = [];
  private isListening = false;

  private handleKeyDown = (event: KeyboardEvent) => {
    const { key, ctrlKey, metaKey, shiftKey } = event;
    const isCtrlOrMeta = ctrlKey || metaKey;

    const activeElement = document.activeElement;
    const isInputFocused =
      activeElement instanceof HTMLInputElement ||
      activeElement instanceof HTMLTextAreaElement ||
      activeElement instanceof HTMLSelectElement ||
      (activeElement instanceof HTMLElement && activeElement.isContentEditable);

    let handled = false;

    // Iteración LIFO (Stack Virtual): Los componentes montados más recientemente
    // (ej. "The Peek" o Modales) procesan primero el atajo. Si lo consumen, se detiene.
    for (let i = this.containers.length - 1; i >= 0; i--) {
      const shortcuts = this.containers[i].current;
      
      for (const shortcut of shortcuts) {
        if (shortcut.key.toLowerCase() !== key.toLowerCase()) continue;
        if (!!shortcut.ctrlOrMeta !== isCtrlOrMeta) continue;
        if (!!shortcut.shift !== shiftKey) continue;
        
        // Prevención estricta de colisiones con inputs
        if (isInputFocused && !shortcut.allowInInput) continue;

        if (shortcut.preventDefault !== false) {
          event.preventDefault();
        }

        shortcut.action(event);
        handled = true;
        break; 
      }
      
      // Detiene la propagación a los componentes en el fondo
      if (handled) break;
    }
  };

  register(container: ShortcutContainer) {
    this.containers.push(container);
    if (!this.isListening && typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown, { capture: true });
      this.isListening = true;
    }
  }

  unregister(container: ShortcutContainer) {
    this.containers = this.containers.filter((c) => c !== container);
    if (this.containers.length === 0 && this.isListening && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown, { capture: true });
      this.isListening = false;
    }
  }
}

const globalKeyboardRouter = new KeyboardRouter();

export function useKeyboardShortcuts(shortcuts: ShortcutConfig[]) {
  const shortcutsRef = useRef(shortcuts);

  // Mantiene los atajos sincronizados con el estado de React sin forzar re-registros
  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts]);

  useEffect(() => {
    const container = {
      get current() {
        return shortcutsRef.current;
      }
    };
    
    globalKeyboardRouter.register(container);

    return () => {
      globalKeyboardRouter.unregister(container);
    };
  }, []);
}
