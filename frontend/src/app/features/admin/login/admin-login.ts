import { Component, signal } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.scss',
})
export class AdminLogin {
  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization").
  readonly form: FormGroup<{ username: FormControl<string>; password: FormControl<string> }>;

  readonly submitting = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly passwordChanged: boolean;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    route: ActivatedRoute,
  ) {
    this.passwordChanged = route.snapshot.queryParamMap.has('passwordChanged');
    this.form = this.formBuilder.nonNullable.group({
      username: ['', Validators.required],
      password: ['', Validators.required],
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorKey.set(null);
    this.submitting.set(true);
    const { username, password } = this.form.getRawValue();

    this.authService.login(username, password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/admin']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorKey.set(
          err?.status === 401 ? 'admin.login.invalidCredentials' : 'admin.common.unexpectedError',
        );
      },
    });
  }
}
