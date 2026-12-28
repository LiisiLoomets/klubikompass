import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  constructor(private supabaseService: SupabaseService) {}

  async getMyUsername(): Promise<string> {
    const { data: userData } = await this.supabaseService.client.auth.getUser();
    if (!userData.user) return '';

    return this.getUsernameOf(userData.user.id);
  }

  async getUsernameOf(userId: string): Promise<string> {
    const { data } = await this.supabaseService.client
      .from('users')
      .select('username')
      .eq('id', userId)
      .maybeSingle();

    return data?.username ?? '';
  }
}
