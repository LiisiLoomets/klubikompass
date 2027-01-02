import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(private supabaseService: SupabaseService) {}

  register(email: string, password: string, username: string) {
    return this.supabaseService.client.auth.signUp({
      email,
      password,
      options: { data: { username, age_confirmed: true } },
    });
  }

  usernameAvailable(name: string) {
    return this.supabaseService.client.rpc('username_available', { name });
  }

  verifyEmail(email: string, token: string) {
    return this.supabaseService.client.auth.verifyOtp({
      email,
      token,
      type: 'email',
    });
  }

  resendCode(email: string) {
    return this.supabaseService.client.auth.resend({ type: 'signup', email });
  }

  sendPasswordReset(email: string) {
    return this.supabaseService.client.auth.resetPasswordForEmail(email);
  }

  verifyRecovery(email: string, token: string) {
    return this.supabaseService.client.auth.verifyOtp({
      email,
      token,
      type: 'recovery',
    });
  }

  updatePassword(password: string) {
    return this.supabaseService.client.auth.updateUser({ password });
  }

  async login(email: string, password: string) {
    return this.supabaseService.client.auth.signInWithPassword({
      email,
      password,
    });
  }

  async logout() {
    return this.supabaseService.client.auth.signOut();
  }

  async getSession() {
    return this.supabaseService.client.auth.getSession();
  }

  getUser() {
    return this.supabaseService.client.auth.getUser();
  }
}
