import { hasDb } from "@/lib/db";
import { mailReady } from "@/lib/mail";
import { providerReady } from "@/lib/oauth";
import { json } from "@/lib/http";

// 화면에서 어떤 로그인 버튼을 켤지 알려 줍니다(키 값은 보내지 않음)
export async function GET() {
  const db = hasDb();
  return json({
    db,
    google: db && providerReady("google"),
    kakao: db && providerReady("kakao"),
    naver: db && providerReady("naver"),
    email: db && mailReady(),
  });
}
