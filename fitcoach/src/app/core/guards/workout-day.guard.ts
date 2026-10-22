import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { of } from 'rxjs';

export const workoutDayGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const user = auth.user();

  if (!user) return of(true);

  // Permitir la navegación para que TodayWorkoutComponent seleccione el próximo
  // día pendiente o muestre la pantalla de resumen sin bloquear ni expulsar al usuario
  return of(true);
};
