import { Directive, computed, signal } from '@angular/core';

/** On a password <input>: `#pw="vcPasswordVisibility"`, then a button calls `pw.toggle()`. */
@Directive({
  selector: 'input[vcPasswordVisibility]',
  exportAs: 'vcPasswordVisibility',
  host: {
    '[attr.type]': 'visible() ? "text" : "password"',
    autocapitalize: 'off',
    spellcheck: 'false',
  },
})
export class PasswordVisibility {
  readonly visible = signal(false);
  readonly type = computed(() => (this.visible() ? 'text' : 'password'));
  toggle(): void {
    this.visible.update((v) => !v);
  }
}
