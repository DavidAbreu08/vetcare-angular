/*
 * File: login.component.ts
 * Project: VetCare
 * Created: Thursday, 20th February 2025 10:25:43 pm
 * Last Modified: Friday, 21st March 2025 4:25:26 pm
 * Copyright © 2025 VetCare
 */

import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { switchMap, finalize } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';

@Component({
  selector: 'app-login',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    CommonModule,
    MatIconModule,
    MatCheckboxModule,
    MatInputModule,
    MatFormFieldModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  standalone: true,
})
export class LoginComponent implements OnInit {
  public loginForm!: FormGroup;
  public errorMessage: string = '';
  public isSubmitting = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }

  public submit() {
    if (this.isSubmitting) return;
    if (this.loginForm.invalid) {
      this.errorMessage = 'Por favor, preencha todos os campos corretamente.';
      return;
    }

    const loginValues = this.loginForm.value;
    this.isSubmitting = true;
    this.errorMessage = '';
    this.authService
      .login(loginValues)
      .pipe(
        switchMap(() => this.authService.getProfile()),
        finalize(() => (this.isSubmitting = false)),
      )
      .subscribe({
        next: (user) => {
          const requested = this.route.snapshot.queryParamMap.get('returnUrl');
          const safeReturn =
            requested?.startsWith('/') &&
            !requested.startsWith('//') &&
            !requested.startsWith('/auth') &&
            !requested.includes('://') &&
            !requested.includes(String.fromCharCode(92));
          this.router.navigateByUrl(
            safeReturn ? requested! : this.authService.landingPage(user.role),
          );
        },
        error: (err) => {
          this.errorMessage =
            'As suas credenciais estão inválidas. Por-favor tente novamente!';
          console.error('Login falhou:', err);
        },
      });
  }
}
