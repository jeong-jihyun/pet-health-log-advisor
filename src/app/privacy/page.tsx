import Link from "next/link";

export const metadata = { title: "개인정보처리방침 — PAWNOTE Care" };

// 구글·카카오·네이버 로그인 게시(검수)에 필요한 개인정보처리방침
export default function PrivacyPage() {
  return (
    <div className="narrow doc">
      <div className="eyebrow">PRIVACY</div>
      <h1 className="headline">개인정보처리방침</h1>
      <p className="muted">시행일 2026년 12월 21일 · PAWNOTE Care(이하 &lsquo;서비스&rsquo;)는 비상업 학습용으로 운영되는 보호자용 반려동물 기록 서비스입니다.</p>

      <h2>1. 모으는 정보</h2>
      <ul>
        <li>로그인 정보: 구글·카카오·네이버에서 받은 고유 번호, 이름(별명), 프로필 사진, 이메일(제공에 동의한 경우), 메일 로그인 때 적은 이메일</li>
        <li>보호자가 직접 적은 정보: 반려동물 프로필·사진, 건강 기록(몸무게·컨디션·증상·예방접종·메모), 일정, 루틴, 장바구니, 찜한 상품</li>
        <li>상품 댓글: 공개글은 누구나 볼 수 있고 이름은 일부만 보입니다(예: 홍*동). 비밀글 내용은 쓴 사람과 운영자만 볼 수 있습니다.</li>
        <li>주문할 때: 받는 분 이름·연락처·주소·요청사항, 주문 상품·금액. 카드 정보는 토스페이먼츠 결제창에서만 입력되고 이 서비스에는 저장되지 않습니다(결제 번호만 보관).</li>
        <li>알림: 앱 안 알림, 메일(끌 수 있음), 휴대폰 알림을 켠 경우 그 기기의 알림 주소</li>
        <li>로그인 유지용 쿠키(1년). 광고·분석 쿠키는 쓰지 않습니다.</li>
      </ul>

      <h2>2. 쓰는 곳</h2>
      <ul>
        <li>로그인과 본인 확인, 보호자가 적은 기록을 저장해 다시 보여 주기</li>
        <li>기록을 바탕으로 한 일반 안내(응급 신호·체중 변화 알림). 진단·처방은 하지 않습니다.</li>
        <li>판매·광고에 쓰지 않습니다.</li>
        <li>제공: 등록된 병원·미용실에 예약을 신청하면 그 업체에 반려동물 이름·종류, 보호자 이름, 날짜·시간·메모가 전달됩니다. 결제는 토스페이먼츠가 처리합니다(지금은 시험 모드).</li>
      </ul>

      <h2>3. 보관과 삭제</h2>
      <ul>
        <li>보관 장소: Neon(데이터베이스), Vercel(서버·사진 저장) — 미국 소재 서버</li>
        <li>반려동물·기록·사진은 화면에서 언제든 지울 수 있고, 지우면 바로 삭제됩니다.</li>
        <li>계정 전체 삭제를 원하면 아래 메일로 요청해 주세요. 7일 안에 모든 정보를 지웁니다.</li>
      </ul>

      <h2>4. 맡기는 곳(처리 위탁)</h2>
      <ul>
        <li>Vercel Inc.(서버·사진 저장), Neon Inc.(데이터베이스), Google(로그인 번호 메일 발송)</li>
      </ul>

      <h2>5. 문의</h2>
      <p>운영자 정지현 · <a className="link" href="mailto:mujuk73@gmail.com">mujuk73@gmail.com</a></p>

      <p style={{ marginTop: 24 }}><Link href="/profile" className="btn btn--ghost btn--sm">내 정보로 돌아가기</Link></p>
    </div>
  );
}
