import { Directive, input, booleanAttribute, HostListener } from '@angular/core';

export type FcButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'nav';
export type FcButtonSize = 'sm' | 'md' | 'icon' | 'workout';

@Directive({
  selector: 'button[fcButton], a[fcButton]',
  standalone: true,
  host: {
    '[class.fc-btn]': 'true',
    '[class.fc-btn-primary]': 'variant() === "primary"',
    '[class.fc-btn-secondary]': 'variant() === "secondary"',
    '[class.fc-btn-ghost]': 'variant() === "ghost"',
    '[class.fc-btn-danger]': 'variant() === "danger"',
    '[class.fc-btn-nav]': 'variant() === "nav"',
    '[class.fc-btn-elevated]': 'elevated()',
    '[class.fc-btn-sm]': 'size() === "sm"',
    '[class.fc-btn-md]': 'size() === "md"',
    '[class.fc-btn-icon]': 'size() === "icon"',
    '[class.fc-btn-workout]': 'size() === "workout"',
    '[class.fc-btn-full]': 'fullWidth()',
    '[class.fc-btn-loading]': 'loading()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[attr.aria-disabled]': 'disabled() || loading() ? "true" : null',
    '[attr.disabled]': 'disabled() ? "" : null'
  }
})
export class FcButtonDirective {
  variant = input<FcButtonVariant>('primary');
  size = input<FcButtonSize>('md');
  elevated = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  loading = input<boolean, unknown>(false, { transform: booleanAttribute });
  fullWidth = input<boolean, unknown>(false, { transform: booleanAttribute });

  @HostListener('click', ['$event'])
  onClick(event: Event) {
    if (this.disabled() || this.loading()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
}
