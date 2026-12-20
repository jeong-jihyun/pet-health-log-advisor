// 구글·카카오·네이버 로그인(OAuth 인증 코드 방식). 키가 있는 곳만 버튼이 보입니다.
export type ProviderId = "google" | "kakao" | "naver";

type Profile = { id: string; email: string | null; emailVerified: boolean; name: string | null; image: string | null };

type Provider = {
  label: string;
  clientId: () => string | undefined;
  clientSecret: () => string | undefined;
  secretRequired: boolean;
  authUrl: string;
  tokenUrl: string;
  scope?: string;
  profile: (accessToken: string) => Promise<Profile>;
};

async function getJson(url: string, token: string) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!r.ok) throw new Error(`profile_${r.status}`);
  return r.json();
}

export const PROVIDERS: Record<ProviderId, Provider> = {
  google: {
    label: "구글",
    clientId: () => process.env.GOOGLE_CLIENT_ID,
    clientSecret: () => process.env.GOOGLE_CLIENT_SECRET,
    secretRequired: true,
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
    async profile(t) {
      const p = await getJson("https://openidconnect.googleapis.com/v1/userinfo", t);
      return { id: String(p.sub), email: p.email ?? null, emailVerified: Boolean(p.email_verified), name: p.name ?? null, image: p.picture ?? null };
    },
  },
  kakao: {
    label: "카카오",
    clientId: () => process.env.KAKAO_CLIENT_ID,
    clientSecret: () => process.env.KAKAO_CLIENT_SECRET,
    secretRequired: false,
    authUrl: "https://kauth.kakao.com/oauth/authorize",
    tokenUrl: "https://kauth.kakao.com/oauth/token",
    async profile(t) {
      const p = await getJson("https://kapi.kakao.com/v2/user/me", t);
      const acc = p.kakao_account ?? {};
      return {
        id: String(p.id),
        email: acc.email ?? null,
        emailVerified: Boolean(acc.is_email_valid && acc.is_email_verified),
        name: acc.profile?.nickname ?? p.properties?.nickname ?? null,
        image: acc.profile?.profile_image_url ?? null,
      };
    },
  },
  naver: {
    label: "네이버",
    clientId: () => process.env.NAVER_CLIENT_ID,
    clientSecret: () => process.env.NAVER_CLIENT_SECRET,
    secretRequired: true,
    authUrl: "https://nid.naver.com/oauth2.0/authorize",
    tokenUrl: "https://nid.naver.com/oauth2.0/token",
    async profile(t) {
      const p = (await getJson("https://openapi.naver.com/v1/nid/me", t)).response ?? {};
      return { id: String(p.id), email: p.email ?? null, emailVerified: Boolean(p.email), name: p.nickname ?? p.name ?? null, image: p.profile_image ?? null };
    },
  },
};

export function isProvider(x: string): x is ProviderId {
  return x in PROVIDERS;
}

export function providerReady(id: ProviderId) {
  const p = PROVIDERS[id];
  return Boolean(p.clientId() && (!p.secretRequired || p.clientSecret()));
}

export function authorizeUrl(id: ProviderId, redirectUri: string, state: string) {
  const p = PROVIDERS[id];
  const q = new URLSearchParams({ response_type: "code", client_id: p.clientId()!, redirect_uri: redirectUri, state });
  if (p.scope) q.set("scope", p.scope);
  if (id === "google") q.set("prompt", "select_account");
  return `${p.authUrl}?${q}`;
}

export async function exchangeCode(id: ProviderId, code: string, redirectUri: string, state: string) {
  const p = PROVIDERS[id];
  const body = new URLSearchParams({ grant_type: "authorization_code", client_id: p.clientId()!, code, redirect_uri: redirectUri, state });
  const secret = p.clientSecret();
  if (secret) body.set("client_secret", secret);
  const r = await fetch(p.tokenUrl, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`token_${r.status}_${j.error ?? ""}`);
  return p.profile(j.access_token as string);
}
