import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase';

const AVATAR_BUCKET = 'avatars';

export interface UserProfile {
  username: string;
  avatarUrl: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  constructor(private supabaseService: SupabaseService) {}

  private get client() {
    return this.supabaseService.client;
  }

  async getMyProfile(): Promise<UserProfile> {
    return this.getProfileOf(await this.getUserId());
  }

  async getProfileOf(userId: string): Promise<UserProfile> {
    const { data } = await this.client
      .from('users')
      .select('username, avatar_url')
      .eq('id', userId)
      .maybeSingle();

    return {
      username: data?.username ?? '',
      avatarUrl: data?.avatar_url ?? null,
    };
  }

  async setMyAvatar(photo: Blob): Promise<string> {
    const userId = await this.getUserId();
    const oldUrl = (await this.getProfileOf(userId)).avatarUrl;
    const path = `${userId}/${crypto.randomUUID()}.jpg`;

    const { error: uploadError } = await this.client.storage
      .from(AVATAR_BUCKET)
      .upload(path, photo, { contentType: 'image/jpeg' });

    if (uploadError) throw uploadError;

    const url = this.client.storage.from(AVATAR_BUCKET).getPublicUrl(path)
      .data.publicUrl;

    const { data, error } = await this.client
      .from('users')
      .update({ avatar_url: url })
      .eq('id', userId)
      .select('id');

    if (error || !data?.length) {
      await this.client.storage.from(AVATAR_BUCKET).remove([path]);
      throw error ?? new Error('Avatar was not saved');
    }

    if (oldUrl) await this.removeFile(oldUrl);
    return url;
  }

  async removeMyAvatar(): Promise<void> {
    const userId = await this.getUserId();
    const oldUrl = (await this.getProfileOf(userId)).avatarUrl;

    const { data, error } = await this.client
      .from('users')
      .update({ avatar_url: null })
      .eq('id', userId)
      .select('id');

    if (error || !data?.length) {
      throw error ?? new Error('Avatar was not removed');
    }

    if (oldUrl) await this.removeFile(oldUrl);
  }

  private async removeFile(url: string): Promise<void> {
    const marker = `/${AVATAR_BUCKET}/`;
    const index = url.indexOf(marker);
    if (index === -1) return;

    const path = decodeURIComponent(
      url.slice(index + marker.length).split('?')[0],
    );

    const { error } = await this.client.storage
      .from(AVATAR_BUCKET)
      .remove([path]);

    if (error) console.error('Old avatar was not removed:', error);
  }

  private async getUserId(): Promise<string> {
    const { data } = await this.client.auth.getUser();
    if (!data.user) throw new Error('Not logged in');
    return data.user.id;
  }

  async changeUsername(username: string): Promise<'ok' | 'taken'> {
    const userId = await this.getUserId();

    const { data, error } = await this.client
      .from('users')
      .update({ username })
      .eq('id', userId)
      .select('id');

    if (error?.code === '23505') return 'taken';
    if (error || !data?.length) {
      throw error ?? new Error('Username was not changed');
    }
    return 'ok';
  }

  async deleteMyAccount(): Promise<void> {
    const userId = await this.getUserId();

    await this.removeFolder('check-in-photos', userId);
    await this.removeFolder(AVATAR_BUCKET, userId);

    const { error } = await this.client.rpc('delete_my_account');
    if (error) throw error;

    await this.client.auth.signOut({ scope: 'local' });
  }

  private async removeFolder(bucket: string, folder: string): Promise<void> {
    const storage = this.client.storage.from(bucket);

    while (true) {
      const { data, error } = await storage.list(folder, { limit: 100 });
      if (error) throw error;
      if (!data?.length) return;

      const { data: removed, error: removeError } = await storage.remove(
        data.map((file) => `${folder}/${file.name}`),
      );
      if (removeError) throw removeError;
      if (!removed?.length) throw new Error(`Could not empty ${bucket}`);
    }
  }
}
