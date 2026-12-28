import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase';

export type Relation = 'none' | 'friends' | 'sent' | 'received';

export interface Person {
  id: string;
  username: string;
}

export interface FriendLink extends Person {
  friendshipId: string;
}

export interface PersonWithRelation extends Person {
  relation: Relation;
  friendshipId?: string;
}

export interface FriendsOverview {
  friends: FriendLink[];
  incoming: FriendLink[]; // requests sent to me
  outgoing: FriendLink[]; // requests I sent
}

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted';
}

@Injectable({
  providedIn: 'root',
})
export class FriendsService {
  constructor(private supabaseService: SupabaseService) {}

  private get client() {
    return this.supabaseService.client;
  }

  async getOverview(): Promise<FriendsOverview> {
    const myId = await this.getUserId();
    const rows = await this.getMyRows(myId);
    const names = await this.getUsernames(
      rows.map((row) => this.otherId(row, myId)),
    );

    const overview: FriendsOverview = {
      friends: [],
      incoming: [],
      outgoing: [],
    };

    for (const row of rows) {
      const id = this.otherId(row, myId);
      const link: FriendLink = {
        id,
        username: names.get(id) ?? '?',
        friendshipId: row.id,
      };

      if (row.status === 'accepted') overview.friends.push(link);
      else if (row.addressee_id === myId) overview.incoming.push(link);
      else overview.outgoing.push(link);
    }

    const byName = (a: Person, b: Person) =>
      a.username.localeCompare(b.username);
    overview.friends.sort(byName);
    overview.incoming.sort(byName);
    overview.outgoing.sort(byName);

    return overview;
  }

  async searchUsers(query: string): Promise<PersonWithRelation[]> {
    const clean = query.trim();
    if (clean.length < 2) return [];

    const myId = await this.getUserId();

    // "_" and "%" are wildcards in a LIKE search, so they are escaped to match literally
    const escaped = clean.replace(/[\\%_]/g, '\\$&');

    const { data, error } = await this.client
      .from('users')
      .select('id, username')
      .ilike('username', `%${escaped}%`)
      .neq('id', myId)
      .order('username')
      .limit(10);

    if (error) throw error;

    const rows = await this.getMyRows(myId);
    const known = new Map<
      string,
      { relation: Relation; friendshipId: string }
    >();

    for (const row of rows) {
      known.set(this.otherId(row, myId), {
        friendshipId: row.id,
        relation:
          row.status === 'accepted'
            ? 'friends'
            : row.requester_id === myId
              ? 'sent'
              : 'received',
      });
    }

    return (data ?? []).map((user) => ({
      id: user.id,
      username: user.username,
      ...(known.get(user.id) ?? { relation: 'none' as const }),
    }));
  }

  async sendRequest(addresseeId: string): Promise<void> {
    // the sender and the "pending" status are filled in by the database
    const { error } = await this.client
      .from('friendships')
      .insert({ addressee_id: addresseeId });

    if (error) throw error;
  }

  async acceptRequest(friendshipId: string): Promise<void> {
    const { data, error } = await this.client
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId)
      .select('id');

    if (error) throw error;
    // the database rules silently skip rows you aren't allowed to change
    if (!data?.length) throw new Error('Request was not accepted');
  }

  // declining, cancelling and unfriending are the same thing: the row goes away
  async removeFriendship(friendshipId: string): Promise<void> {
    const { data, error } = await this.client
      .from('friendships')
      .delete()
      .eq('id', friendshipId)
      .select('id');

    if (error) throw error;
    if (!data?.length) throw new Error('Friendship was not removed');
  }

  async getFriendCount(): Promise<number> {
    const myId = await this.getUserId();

    const { count } = await this.client
      .from('friendships')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'accepted')
      .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`);

    return count ?? 0;
  }

  async isFriend(userId: string): Promise<boolean> {
    const { data, error } = await this.client.rpc('is_friend', {
      other: userId,
    });
    if (error) throw error;
    return data === true;
  }

  async getFriendCountOf(userId: string): Promise<number> {
    const { data, error } = await this.client.rpc('friend_count_of', {
      target: userId,
    });
    if (error) throw error;
    return data ?? 0;
  }

  async getIncomingCount(): Promise<number> {
    const myId = await this.getUserId();

    const { count } = await this.client
      .from('friendships')
      .select('id', { count: 'exact', head: true })
      .eq('addressee_id', myId)
      .eq('status', 'pending');

    return count ?? 0;
  }

  private async getMyRows(myId: string): Promise<FriendshipRow[]> {
    const { data, error } = await this.client
      .from('friendships')
      .select('id, requester_id, addressee_id, status')
      .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`);

    if (error) throw error;
    return (data ?? []) as FriendshipRow[];
  }

  private async getUsernames(ids: string[]): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    const unique = [...new Set(ids)];
    if (!unique.length) return names;

    const { data, error } = await this.client
      .from('users')
      .select('id, username')
      .in('id', unique);

    if (error) throw error;

    (data ?? []).forEach((user) => names.set(user.id, user.username));
    return names;
  }

  private otherId(row: FriendshipRow, myId: string): string {
    return row.requester_id === myId ? row.addressee_id : row.requester_id;
  }

  private async getUserId(): Promise<string> {
    const { data } = await this.client.auth.getUser();
    if (!data.user) throw new Error('Not logged in');
    return data.user.id;
  }
}
