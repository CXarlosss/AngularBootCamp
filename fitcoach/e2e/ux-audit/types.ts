export type AuditSectionId =
  | '0-primitives'
  | '1-shell'
  | '2-auth'
  | '3-today-workout'
  | '4-client-dashboard'
  | '5-progress'
  | '6-chat'
  | '7-gamification'
  | '8-coach-clients'
  | '9-routine-builder'
  | '10-settings';

export type UserRole = 'public' | 'client' | 'coach';

export interface RouteTarget {
  name: string;
  path: string;
  role: UserRole;
  waitForSelector?: string;
  notes?: string;
}

export interface SectionDefinition {
  id: AuditSectionId;
  index: number;
  slug: string;
  title: string;
  description: string;
  routes: RouteTarget[];
}

export interface ViewportConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  isMobile: boolean;
  hasTouch: boolean;
  description: string;
}

export type ThemeMode = 'dark' | 'light';
export type ScenarioMode = 'default' | 'text-200' | 'reduced-motion';

export interface HorizontalOverflowIssue {
  tag: string;
  className: string;
  id: string;
  right: number;
  width: number;
  selector: string;
}

export interface TouchTargetIssue {
  selector: string;
  tag: string;
  text: string;
  width: number;
  height: number;
  level: 'FAIL_CRITICAL' | 'WARNING_TOUCH';
  reason: string;
}

export interface AxeIssue {
  id: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  description: string;
  help: string;
  helpUrl: string;
  nodesCount: number;
  targetElements: string[];
}

export interface RouteAuditResult {
  section: string;
  route: string;
  routeName: string;
  viewport: string;
  theme: ThemeMode;
  scenario: ScenarioMode;
  screenshotPath: string;
  hasHorizontalOverflow: boolean;
  scrollWidth: number;
  innerWidth: number;
  overflowIssues: HorizontalOverflowIssue[];
  touchTargetIssues: TouchTargetIssue[];
  criticalTouchTargetsCount: number;
  warningTouchTargetsCount: number;
  axeCriticalCount: number;
  axeSeriousCount: number;
  axeIssues: AxeIssue[];
  passedGate: boolean;
}

