import { NextResponse, type NextRequest } from "next/server";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** 정식 주소(PUBLIC_URL)가 있으면 그것을, 없으면 요청 주소를 씁니다. 소셜 로그인 돌아올 주소에 사용 */
export function baseUrl(req: NextRequest) {
  return (process.env.PUBLIC_URL || req.nextUrl.origin).replace(/\/$/, "");
}
