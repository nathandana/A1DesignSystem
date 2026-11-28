/**
 * Backlog — Supabase backend. Maps the snake_case `backlog_*` tables to the
 * camelCase records in `types.ts`. Shared + attributed, like edit_history: every
 * signed-in user reads/writes every row. Live updates come from a Realtime channel
 * with an 8s poll fallback (mirrors projects/cloudSync.js).
 */
import { supabase } from '../../lib/supabase.js';
import type {
  BacklogBackend, CreateItemRow, AddCommentRow, AddNotificationRow,
} from './backend';
import type {
  BacklogComment, BacklogItem, BacklogNotification, BacklogUser, UpdateTicketPatch,
} from './types';
import { normalizeTicketType } from './types';

// Select all columns with `*` so an optional / just-added column (e.g. `reviews`, added
// for the Virtual Team) never breaks reads on a DB that hasn't run that migration yet —
// `itemFromRow` defaults any missing field. The full field list lives in `itemFromRow`.
const ITEM_COLS = '*';
const ITEM_PAGE_SIZE = 100;

/* eslint-disable @typescript-eslint/no-explicit-any */
function itemFromRow(r: any): BacklogItem {
  return {
    id: r.id,
    number: r.number,
    title: r.title,
    description: r.description ?? null,
    type: normalizeTicketType(r.type),
    status: r.status,
    priority: r.priority ?? null,
    complexity: r.complexity ?? null,
    scopeKind: r.scope_kind,
    scopeRef: r.scope_ref ?? null,
    scopeLabel: r.scope_label ?? null,
    createdBy: r.created_by ?? null,
    createdByEmail: r.created_by_email ?? null,
    assigneeId: r.assignee_id ?? null,
    assigneeEmail: r.assignee_email ?? null,
    awaitingRequester: !!r.awaiting_requester,
    duplicateOf: r.duplicate_of ?? null,
    links: r.links ?? [],
    attachmentRefs: r.attachment_refs ?? [],
    voteCount: r.vote_count ?? 0,
    reviews: r.reviews ?? {},
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function commentFromRow(r: any): BacklogComment {
  return {
    id: r.id,
    itemId: r.item_id,
    kind: r.kind,
    body: r.body ?? null,
    meta: r.meta ?? null,
    userId: r.user_id ?? null,
    userEmail: r.user_email ?? null,
    createdAt: r.created_at,
  };
}

function notificationFromRow(r: any): BacklogNotification {
  return {
    id: r.id,
    userId: r.user_id,
    itemId: r.item_id ?? null,
    kind: r.kind,
    body: r.body ?? null,
    read: !!r.read,
    createdAt: r.created_at,
  };
}

/** Translate a typed patch to a DB update payload (snake_case). */
function rowFromPatch(patch: UpdateTicketPatch): Record<string, unknown> {
  const map: Record<string, string> = {
    title: 'title', description: 'description', type: 'type', status: 'status',
    priority: 'priority', complexity: 'complexity', scopeKind: 'scope_kind',
    scopeRef: 'scope_ref', scopeLabel: 'scope_label', assigneeId: 'assignee_id',
    assigneeEmail: 'assignee_email', awaitingRequester: 'awaiting_requester',
    duplicateOf: 'duplicate_of', links: 'links', attachmentRefs: 'attachment_refs', reviews: 'reviews',
  };
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    const col = map[k];
    if (col) out[col] = v;
  }
  return out;
}

export function createSupabaseBackend(getUser: () => BacklogUser | null): BacklogBackend {
  const sb = supabase!; // only constructed when supabaseConfigured

  return {
    async listItems() {
      const rows: any[] = [];

      // Use the unique number index as a cursor: bounded JSON aggregation per
      // request, no growing OFFSET scan and no page shifts when tickets arrive.
      let before: number | null = null;
      for (;;) {
        let query = sb.from('backlog_items').select(ITEM_COLS)
          .order('number', { ascending: false }).limit(ITEM_PAGE_SIZE);
        if (before !== null) query = query.lt('number', before);
        const { data, error, status } = await query;
        if (error) {
          throw Object.assign(new Error(error.message), {
            code: error.code || 'BACKLOG_READ_FAILED', status, operation: 'backlog_items.list', before,
          });
        }
        rows.push(...(data ?? []));
        if (!data || data.length < ITEM_PAGE_SIZE) break;
        before = data[data.length - 1].number;
      }

      return rows.map(itemFromRow);
    },

    async createItem(row: CreateItemRow) {
      const { data, error } = await sb.from('backlog_items').insert({
        title: row.title,
        description: row.description ?? null,
        type: row.type ?? 'feature',
        priority: row.priority ?? null,
        complexity: row.complexity ?? null,
        scope_kind: row.scopeKind ?? 'general',
        scope_ref: row.scopeRef ?? null,
        scope_label: row.scopeLabel ?? null,
        created_by: row.createdBy ?? null,
        created_by_email: row.createdByEmail ?? null,
        attachment_refs: row.attachmentRefs ?? [],
      }).select(ITEM_COLS).single();
      if (error) throw error;
      return itemFromRow(data);
    },

    async updateItem(id: string, patch: UpdateTicketPatch) {
      const row = rowFromPatch(patch);
      let { data, error } = await sb
        .from('backlog_items').update(row).eq('id', id).select(ITEM_COLS).single();
      // Older shared workspaces predate the virtual-team `reviews` column. Keep the
      // actual review/questions usable while that optional stamp is waiting for migration.
      if (error && 'reviews' in row && /reviews|schema cache|column/i.test(error.message || '')) {
        const { reviews: _reviews, ...legacyRow } = row;
        if (Object.keys(legacyRow).length) {
          ({ data, error } = await sb
            .from('backlog_items').update(legacyRow).eq('id', id).select(ITEM_COLS).single());
        } else {
          // A review may only update its stamp. With no legacy fields left to write,
          // read the current row so the caller can still add its questions/comments.
          ({ data, error } = await sb
            .from('backlog_items').select(ITEM_COLS).eq('id', id).single());
        }
      }
      if (error) {
        console.warn('[backlog] updateItem failed', error);
        if (patch.type === 'epic' && /check constraint|backlog_items_type_check/i.test(error.message)) {
          throw new Error(
            'Epic is not enabled in this Supabase workspace yet. Run apps/a1-web/supabase/migrations/20260625_a1_164_ticket_types.sql in the Supabase SQL editor.',
          );
        }
        throw new Error(error.message || 'Could not update the ticket.');
      }
      return itemFromRow(data);
    },

    async removeItem(id: string) {
      const { error } = await sb.from('backlog_items').delete().eq('id', id);
      if (error) console.warn('[backlog] removeItem failed', error);
    },

    async mergeItem(fromId: string, toId: string) {
      // Move the human thread onto the survivor; leave the activity log on the closed
      // duplicate so its own history stays intact.
      const { error: cErr } = await sb.from('backlog_comments')
        .update({ item_id: toId })
        .eq('item_id', fromId)
        .in('kind', ['comment', 'question', 'answer']);
      if (cErr) console.warn('[backlog] mergeItem comments failed', cErr);

      // Combine votes: copy the duplicate's voters onto the survivor (ignoring anyone who
      // already voted there). The vote-count trigger recomputes the survivor's total.
      const { data: voters, error: vErr } = await sb.from('backlog_votes')
        .select('user_id').eq('item_id', fromId);
      if (vErr) { console.warn('[backlog] mergeItem votes read failed', vErr); return; }
      if (voters && voters.length) {
        const { error: upErr } = await sb.from('backlog_votes')
          .upsert(voters.map((v: any) => ({ item_id: toId, user_id: v.user_id })),
            { onConflict: 'item_id,user_id' });
        if (upErr) console.warn('[backlog] mergeItem votes upsert failed', upErr);
      }
    },

    async listComments(itemId: string) {
      const { data, error } = await sb
        .from('backlog_comments').select('*').eq('item_id', itemId)
        .order('created_at', { ascending: true });
      if (error) { console.warn('[backlog] listComments failed', error); return []; }
      return (data ?? []).map(commentFromRow);
    },

    async addComment(c: AddCommentRow) {
      const { data, error } = await sb.from('backlog_comments').insert({
        item_id: c.itemId, kind: c.kind ?? 'comment', body: c.body ?? null,
        meta: c.meta ?? null, user_id: c.userId ?? null, user_email: c.userEmail ?? null,
      }).select('*').single();
      if (error) throw error;
      return commentFromRow(data);
    },

    async votedItemIds() {
      const user = getUser();
      if (!user) return [];
      const { data, error } = await sb
        .from('backlog_votes').select('item_id').eq('user_id', user.id);
      if (error) { console.warn('[backlog] votedItemIds failed', error); return []; }
      return (data ?? []).map((r: any) => r.item_id);
    },

    async setVote(itemId: string, voted: boolean) {
      const user = getUser();
      if (!user) return;
      if (voted) {
        const { error } = await sb.from('backlog_votes')
          .upsert({ item_id: itemId, user_id: user.id }, { onConflict: 'item_id,user_id' });
        if (error) console.warn('[backlog] vote failed', error);
      } else {
        const { error } = await sb.from('backlog_votes')
          .delete().eq('item_id', itemId).eq('user_id', user.id);
        if (error) console.warn('[backlog] unvote failed', error);
      }
    },

    async listNotifications() {
      const user = getUser();
      if (!user) return [];
      const { data, error } = await sb
        .from('backlog_notifications').select('*').eq('user_id', user.id)
        .order('created_at', { ascending: false }).limit(100);
      if (error) { console.warn('[backlog] listNotifications failed', error); return []; }
      return (data ?? []).map(notificationFromRow);
    },

    async addNotifications(rows: AddNotificationRow[]) {
      if (!rows.length) return;
      const { error } = await sb.from('backlog_notifications').insert(
        rows.map((n) => ({
          user_id: n.userId, item_id: n.itemId ?? null, kind: n.kind, body: n.body ?? null,
        })),
      );
      if (error) console.warn('[backlog] addNotifications failed', error);
    },

    async markRead(ids: string[]) {
      if (!ids.length) return;
      const { error } = await sb.from('backlog_notifications').update({ read: true }).in('id', ids);
      if (error) console.warn('[backlog] markRead failed', error);
    },

    subscribe(cb: () => void) {
      let channel: ReturnType<typeof sb.channel> | null = null;
      (async () => {
        try {
          const { data } = await sb.auth.getSession();
          if (data?.session?.access_token) sb.realtime.setAuth(data.session.access_token);
        } catch { /* ignore */ }
        channel = sb
          .channel('backlog_changes')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'backlog_items' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'backlog_comments' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'backlog_notifications' }, cb)
          .subscribe();
      })();
      // Live updates arrive via the Realtime channel above. The old 8s poll fallback
      // was removed (it re-ran select('*') on every table each tick — heavy egress);
      // use the Account "Sync now" action to refresh manually.
      return () => {
        if (channel) sb.removeChannel(channel);
      };
    },
  };
}
