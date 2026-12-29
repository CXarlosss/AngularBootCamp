import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { ClientLayoutComponent } from './client-layout.component';
import { workoutDayGuard } from '../../core/guards/workout-day.guard';

declare const ngDevMode: boolean | undefined;

const DEV_ONLY_ROUTES: Routes =
  typeof ngDevMode === 'undefined' || ngDevMode
    ? [
        {
          path: 'dev/streak',
          loadComponent: () =>
            import('../dev/streak-demo/streak-widget-demo.component')
              .then(m => m.StreakWidgetDemoComponent),
        },
      ]
    : [];

export const CLIENT_ROUTES: Routes = [
  {
    path: '',
    component: ClientLayoutComponent,
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./dashboard/client-dashboard.component')
            .then(m => m.ClientDashboardComponent),
      },
      ...DEV_ONLY_ROUTES,
      {
        path: 'workout',
        canActivate: [workoutDayGuard],
        loadComponent: () =>
          import('./today-workout/today-workout.component')
            .then(m => m.TodayWorkoutComponent),
      },
      {
        path: 'workout/:dayId',
        canActivate: [workoutDayGuard],
        loadComponent: () =>
          import('./today-workout/today-workout.component')
            .then(m => m.TodayWorkoutComponent),
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./progress/client-progress.component')
            .then(m => m.ClientProgressComponent),
      },
      {
        path: 'chat',
        loadComponent: () =>
          import('./chat/client-chat.component')
            .then(m => m.ClientChatComponent),
      },
      {
        path: 'rank',
        loadComponent: () =>
          import('./rank/rank-page.component')
            .then(m => m.RankPageComponent),
      },
      {
        path: 'rewards',
        loadComponent: () =>
          import('./rewards/rewards-page.component')
            .then(m => m.RewardsPageComponent),
      },
      {
        path: 'profile/frames',
        pathMatch: 'full',
        redirectTo: () =>
          inject(Router).createUrlTree(['/client/profile/banner'], {
            queryParams: { tab: 'frame' },
          }),
      },
      {
        path: 'profile/banner',
        loadComponent: () =>
          import('./profile/banner-selector/banner-selector.component')
            .then(m => m.BannerSelectorComponent),
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./history/workout-history.page')
            .then(m => m.WorkoutHistoryPageComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./profile/profile-edit.component')
            .then(m => m.ProfileEditComponent),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ]
  },
];
