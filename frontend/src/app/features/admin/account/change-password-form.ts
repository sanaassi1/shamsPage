import { Component, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../../core/services/auth.service';
import { ApiError } from '../../../core/models/api-error.model';

export const MIN_PASSWORD_LENGTH = 12;

interface ChangePasswordControls {
  currentPassword: FormControl<string>;
  newPassword: FormControl<string>;
  confirmPassword: FormControl<string>;
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { newPassword, confirmPassword } = (group as FormGroup<ChangePasswordControls>).getRawValue();
  return confirmPassword && newPassword !== confirmPassword ? { mismatch: true } : null;
}

@Component({
  selector: 'app-change-password-form',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './change-password-form.html',
  styleUrl: './change-password-form.scss',
})
export class ChangePasswordForm {
  // Built in the constructor body — see AdminLogin for why field initializers can't use formBuilder.
  readonly form: FormGroup<ChangePasswordControls>;

  readonly minLength = MIN_PASSWORD_LENGTH;
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly currentErrorKey = signal<string | null>(null);
  readonly newErrorKey = signal<string | null>(null);
  readonly errorKey = signal<string | null>(null);

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {
    this.form = this.formBuilder.nonNullable.group(
      {
        currentPassword: ['', Validators.required],
        newPassword: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: passwordsMatch },
    );
  }

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.currentErrorKey.set(null);
    this.newErrorKey.set(null);
    this.errorKey.set(null);
    this.submitting.set(true);
    const { currentPassword, newPassword } = this.form.getRawValue();

    this.authService.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.submitting.set(false);
        this.authService.logout();
        this.router.navigate(['/admin/login'], { queryParams: { passwordChanged: 1 } });
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        const fields = (err.error as ApiError | null)?.fieldErrors?.map((f) => f.field) ?? [];
        if (err.status === 400 && fields.includes('currentPassword')) {
          this.currentErrorKey.set('admin.changePassword.wrongCurrent');
        } else if (err.status === 400 && fields.includes('newPassword')) {
          this.newErrorKey.set('admin.changePassword.sameAsCurrent');
        } else {
          this.errorKey.set('admin.common.unexpectedError');
        }
      },
    });
  }
}
