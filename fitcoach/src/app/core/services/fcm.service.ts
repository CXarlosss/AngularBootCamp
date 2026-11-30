import { Injectable, signal, computed } from '@angular/core';
import type { FirebaseApp } from 'firebase/app';
import type { Messaging } from 'firebase/messaging';
import { supabase } from '../supabase.client';
import { environment } from '../../../environments/environment';

export type FcmPermissionState = 'unknown' | 'granted' | 'denied' | 'unsupported';

@Injectable({ providedIn: 'root' })
export class FcmService {
  private supabase = supabase;
  private messaging: Messaging | null = null;
  private app: FirebaseApp | null = null;
  private messagingModule: typeof import('firebase/messaging') | null = null;
  private foregroundSubscribed = false;

  // Estado reactivo
  permission = signal<FcmPermissionState>('unknown');
  token = signal<string | null>(null);
  isSupported = signal<boolean>(true);

  // Computed: ¿debería mostrarse el banner?
  shouldShowBanner = computed(() => {
    const perm = this.permission();
    return (perm as string) === 'unknown' || (perm as string) === 'default';
  });

  private async ensureFirebaseMessaging(): Promise<{
    messaging: Messaging;
    mod: typeof import('firebase/messaging');
  }> {
    if (this.messaging && this.messagingModule) {
      return { messaging: this.messaging, mod: this.messagingModule };
    }
    const [appMod, messagingMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/messaging')
    ]);
    if (!this.app) {
      this.app = appMod.initializeApp((environment as any).firebase);
    }
    this.messaging = messagingMod.getMessaging(this.app);
    this.messagingModule = messagingMod;
    return { messaging: this.messaging, mod: messagingMod };
  }

  async initialize(): Promise<void> {
    // 1. Verificar soporte de notificaciones
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      this.isSupported.set(false);
      this.permission.set('unsupported');
      return;
    }

    // 2. Verificar estado actual del permiso
    const currentPerm = Notification.permission;
    this.permission.set(currentPerm as FcmPermissionState);

    if (currentPerm !== 'granted') {
      return; // Cargar Firebase bajo demanda solo al activar notificaciones
    }

    // 3. Si ya tiene permiso, cargar Firebase dinámicamente y registrar token
    await this.ensureFirebaseMessaging();
    await this.registerToken();
    this.listenToForegroundMessages();
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isSupported() || this.permission() === 'denied') {
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      this.permission.set(result as FcmPermissionState);

      if (result === 'granted') {
        await this.ensureFirebaseMessaging();
        await this.registerToken();
        this.listenToForegroundMessages();
        return true;
      }

      return false;
    } catch (err) {
      console.error('[FCM] Permission request failed:', err);
      return false;
    }
  }

  private async registerToken(): Promise<void> {
    if (!this.messaging || !this.messagingModule) return;

    try {
      let swRegistration: ServiceWorkerRegistration;
      try {
        swRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
          scope: '/firebase-cloud-messaging-push-scope'
        });
      } catch (swErr) {
        console.warn('[FCM] Error registrando worker dedicado, usando default:', swErr);
        swRegistration = await navigator.serviceWorker.ready;
      }

      const currentToken = await this.messagingModule.getToken(this.messaging, {
        vapidKey: (environment as any).firebase.vapidKey,
        serviceWorkerRegistration: swRegistration
      });

      if (currentToken) {
        this.token.set(currentToken);
        await this.persistToken(currentToken);
      } else {
        console.warn('[FCM] No token available');
      }
    } catch (err) {
      console.error('[FCM] Token registration failed:', err);
    }
  }

  private async persistToken(token: string): Promise<void> {
    const { data: { user } } = await this.supabase.auth.getUser();
    if (!user) return;

    const { error } = await this.supabase.rpc('upsert_fcm_token', {
      target_user_id: user.id,
      target_token: token,
      target_device: this.detectDeviceType()
    });

    if (error) {
      console.error('[FCM] Failed to persist token:', error);
    }
  }

  private listenToForegroundMessages(): void {
    if (!this.messaging || !this.messagingModule || this.foregroundSubscribed) return;
    this.foregroundSubscribed = true;

    this.messagingModule.onMessage(this.messaging, (payload) => {
      console.log('[FCM] Foreground message:', payload);
      this.showInAppToast(payload);
    });
  }

  private showInAppToast(payload: any): void {
    console.log('[FCM] In-app toast:', payload.notification?.title, payload.notification?.body);
  }

  async unregister(): Promise<void> {
    if (!this.messaging || !this.messagingModule || !this.token()) return;

    try {
      await this.messagingModule.deleteToken(this.messaging);
      this.token.set(null);
    } catch (err) {
      console.error('[FCM] Token deletion failed:', err);
    }
  }

  private detectDeviceType(): string {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return 'android';
    if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
    return 'web';
  }
}
