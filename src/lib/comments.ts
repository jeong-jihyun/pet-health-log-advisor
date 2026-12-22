// 상품 댓글: 공개글·비밀글, 답글 한 단계. 비밀글은 쓴 사람과 운영자만 내용을 본다(가리기는 반드시 서버에서).
export const COMMENT_MAX = 500;
export type Reply = { id: string; author: string; seller: boolean; body: string; mine: boolean; edited: boolean; canEdit: boolean; canDelete: boolean; createdAt: string };
export type Comment = Reply & { secret: boolean; hidden: boolean; deleted: boolean; canReply: boolean; lockSecret: boolean; replies: Reply[]; productId: string; productName?: string; waiting?: boolean };
type Row = Record<string, unknown>;

/** 정지현 → 정*현, 이름이 없으면 '보호자' */
export function maskName(name: unknown) {
  const xs = [...String(name ?? "").trim()];
  if (!xs.length) return "보호자";
  if (xs.length === 1) return "*";
  if (xs.length === 2) return `${xs[0]}*`;
  return xs[0] + "*".repeat(Math.min(xs.length - 2, 4)) + xs[xs.length - 1];
}
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

/** 표의 줄을 보는 사람에 맞게 바꾼다. 볼 수 없는 비밀글은 내용·답글을 아예 담지 않는다 */
export function shapeComments(rows: Row[], me: string | null, admin: boolean): Comment[] {
  const one = (r: Row): Reply => {
    const mine = !!me && String(r.user_id) === me;
    return { id: String(r.id), author: r.is_admin ? "판매자" : maskName(r.name), seller: !!r.is_admin, body: String(r.body), mine,
      edited: !!r.edited_at, canEdit: mine && !r.deleted, canDelete: (mine || admin) && !r.deleted, createdAt: iso(r.created_at) };
  };
  return rows.filter((r) => !r.parent_id).map((r) => {
    const base = one(r), secret = !!r.secret, open = !secret || base.mine || admin, deleted = !!r.deleted;
    const kids = rows.filter((x) => x.parent_id && String(x.parent_id) === base.id).sort((a, b) => iso(a.created_at).localeCompare(iso(b.created_at)));
    return { ...base, body: open && !deleted ? base.body : "", secret, hidden: !open, deleted, canReply: !!me && open && !deleted,
      lockSecret: secret && kids.some((k) => String(k.user_id) !== String(r.user_id)),
      replies: open ? kids.map(one) : [], productId: String(r.product_id), productName: r.product_name ? String(r.product_name) : undefined,
      waiting: admin ? !deleted && !base.seller && !kids.some((k) => k.is_admin) : undefined };
  });
}

export function checkBody(v: unknown): { body: string } | { message: string } {
  const body = String(v ?? "").replace(/\r\n/g, "\n").trim();
  if (!body) return { message: "내용을 적어 주세요." };
  if ([...body].length > COMMENT_MAX) return { message: `댓글은 ${COMMENT_MAX}자까지 적을 수 있어요.` };
  return { body };
}
