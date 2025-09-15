import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-auth-redirect',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="auth-container">
      <h2 *ngIf="!success">Login</h2>
      <form *ngIf="!success" [formGroup]="loginForm" (ngSubmit)="onSubmit()">
        <label>
          Username:
          <input formControlName="username" type="text" required />
        </label>
        <label>
          Password:
          <input formControlName="password" type="password" required />
        </label>
        <button type="submit" [disabled]="loading || loginForm.invalid">
          {{ loading ? 'Authenticating...' : 'Login' }}
        </button>
      </form>

      <p *ngIf="error" class="error">{{ error }}</p>
      <p *ngIf="success" class="success">Authentication successful! Redirecting...</p>
    </div>
  `,
  styles: [`
    .auth-container {
      display: flex; flex-direction: column; align-items: center;
      margin-top: 5rem; font-family: Arial, sans-serif;
      max-width: 400px; margin-left: auto; margin-right: auto;
    }
    form {
      display: flex; flex-direction: column; width: 100%; gap: 1rem;
    }
    label {
      display: flex; flex-direction: column; font-size: 0.9rem;
    }
    input {
      padding: 0.5rem; font-size: 1rem;
    }
    button {
      padding: 0.5rem; font-size: 1rem; cursor: pointer;
    }
    .error { color: red; margin-top: 1rem; }
    .success { color: green; margin-top: 1rem; }
  `]
})
export class AuthRedirectComponent implements OnInit {
  loginForm!: FormGroup;
  loading = false;
  error: string | null = null;
  success = false;

  private pfBaseUrl = 'https://localhost:9031';  // PingFederate base
  private flowId: string | null = null;
  private resumePath: string | null = null;

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.flowId = this.route.snapshot.queryParamMap.get('flowId');
    this.resumePath = this.route.snapshot.queryParamMap.get('resumePath');

    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });

    if (!this.flowId) {
      this.error = 'Missing flowId from PingFederate redirect';
    }
  }

  onSubmit(): void {
    if (!this.flowId) {
      this.error = 'No flowId present';
      return;
    }

    const { username, password } = this.loginForm.value;
    if (!username || !password) return;

    this.loading = true;
    this.error = null;

    this.http.post<any>(
      `${this.pfBaseUrl}/pf-ws/authn/flows/${this.flowId}`,
      { inputs: { username, password } },
      {
        headers: { 'X-XSRF-Header': 'PingFederate' } // value can be any non-empty string
      }
    )
    .subscribe({
      next: (resp) => {
        if (resp.status === 'SUCCESS' && resp.resumeUrl) {
          this.success = true;
          setTimeout(() => {
            window.location.href = `${this.pfBaseUrl}${resp.resumeUrl}`;
          }, 500);
        } else {
          this.error = `Auth failed: ${resp.status}`;
        }
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || `Login error: ${err.statusText}`;
        this.loading = false;
      }
    });    
  }
}
