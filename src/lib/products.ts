// 쇼핑 진열 상품(모의). 실제 판매·결제는 하지 않는다. 가격·구성은 예시.
// 상품 그림은 ProductArt(SVG)로 그린다 — 외부 사진·상표 없음.
import type { Species } from "./demo";

export type ProductCat = "food" | "snack" | "care" | "goods" | "toy";
export type ProductFor = Exclude<Species, "other"> | "all";
export type ArtKind =
  | "bag" | "can" | "pouch" | "bone" | "stick" | "jar" | "bottle" | "brush" | "pad" | "ball"
  | "mouse" | "rope" | "wand" | "bowl" | "bed" | "leash" | "carrier" | "scratcher" | "hay" | "clipper";
export type Tone = "sage" | "blue" | "lav" | "sand" | "rose";

export type Product = {
  id: string;
  name: string;
  desc: string; // 카드 한 줄
  detail: string; // 상세 설명
  spec: string; // 구성·용량
  price: number;
  cat: ProductCat;
  for: ProductFor[];
  art: ArtKind;
  tone: Tone;
  pick?: boolean; // 추천
  isNew?: boolean;
};

export const PRODUCT_CATS: { id: ProductCat; label: string; icon: string; tone: Tone }[] = [
  { id: "food", label: "사료", icon: "bowl", tone: "sage" },
  { id: "snack", label: "간식", icon: "heart", tone: "blue" },
  { id: "care", label: "케어", icon: "scissors", tone: "lav" },
  { id: "goods", label: "용품", icon: "bag", tone: "sand" },
  { id: "toy", label: "장난감", icon: "activity", tone: "sage" },
];

export const FOR_LABEL: Record<ProductFor, string> = { dog: "강아지", cat: "고양이", rabbit: "토끼", all: "모두" };

const P = (id: string, name: string, desc: string, price: number, cat: ProductCat, forWho: ProductFor[], art: ArtKind, tone: Tone, spec: string, detail: string, flags: { pick?: boolean; isNew?: boolean } = {}): Product =>
  ({ id, name, desc, price, cat, for: forWho, art, tone, spec, detail, ...flags });

export const products: Product[] = [
  // 사료
  P("p1", "데일리 케어 사료", "균형 잡힌 매일 식사", 29000, "food", ["dog"], "bag", "sage", "2kg", "닭고기와 현미로 만든 기본 사료예요. 알갱이가 작아 소형·중형견이 먹기 편해요.", { pick: true }),
  P("p5", "그레인프리 사료", "곡물 없는 레시피", 34000, "food", ["dog"], "bag", "sand", "2kg", "곡물 대신 고구마·완두로 만든 사료예요. 연어와 칠면조가 들어 있어요."),
  P("p7", "시니어 부드러운 사료", "7살 이후 아이를 위해", 36000, "food", ["dog"], "bag", "lav", "1.8kg", "물에 불리면 금방 부드러워지는 알갱이예요. 나이 든 아이의 식사 시간을 편하게 해 줘요."),
  P("p8", "퍼피 성장 사료", "1살 전 아기 강아지용", 31000, "food", ["dog"], "bag", "blue", "1.5kg", "작은 알갱이에 단백질을 넉넉히 담았어요. 하루 양은 포장 안내를 따라 주세요.", { isNew: true }),
  P("p9", "인도어 캣 사료", "실내 고양이 맞춤", 27000, "food", ["cat"], "bag", "lav", "1.5kg", "실내에서 지내는 고양이를 위해 열량을 알맞게 맞췄어요. 닭고기·참치 맛이에요.", { pick: true }),
  P("p10", "키튼 사료", "아기 고양이 첫 사료", 25000, "food", ["cat"], "bag", "rose", "1kg", "이가 작은 아기 고양이도 씹기 쉬운 작은 알갱이예요."),
  P("p11", "참치 습식 캔 12개", "물 마시기 싫어하는 아이에게", 19800, "food", ["cat"], "can", "blue", "85g × 12개", "촉촉한 습식 캔이에요. 건사료에 섞어 주면 수분을 함께 챙길 수 있어요."),
  P("p12", "닭가슴살 파우치 10개", "한 끼 토핑용", 14500, "food", ["dog", "cat"], "pouch", "sand", "70g × 10개", "부드러운 닭가슴살을 한 번 먹을 만큼씩 담았어요. 사료 위에 올려 주세요."),
  P("p13", "토끼 펠렛 사료", "티모시 함량 높은 펠렛", 18000, "food", ["rabbit"], "bag", "sage", "1kg", "티모시 건초를 눌러 만든 펠렛이에요. 건초와 함께 주세요."),
  P("p14", "티모시 건초", "토끼 식단의 기본", 12000, "food", ["rabbit"], "hay", "sage", "500g", "줄기와 잎이 고르게 섞인 1번 컷 티모시예요. 늘 넉넉히 채워 두세요.", { pick: true }),
  // 간식
  P("p2", "동결건조 닭가슴살", "훈련 보상용 한입 간식", 9800, "snack", ["dog", "cat"], "jar", "blue", "60g", "닭가슴살만 얼려 말렸어요. 손으로 쉽게 부숴 양을 맞출 수 있어요.", { pick: true }),
  P("p6", "치석 관리 껌", "씹는 재미와 입 냄새 관리", 11000, "snack", ["dog"], "bone", "sage", "10개입", "단단하게 씹히는 모양이라 오래 즐겨요. 다 먹을 때까지 곁에서 지켜봐 주세요."),
  P("p15", "고구마 말랭이", "달콤한 자연 간식", 8500, "snack", ["dog"], "stick", "sand", "120g", "고구마만 얇게 썰어 말렸어요. 작게 잘라 주면 산책 보상으로 좋아요."),
  P("p16", "오리 목뼈 스틱", "오래 씹는 간식", 12500, "snack", ["dog"], "stick", "rose", "8개입", "오리고기를 길게 말려 만든 스틱이에요.", { isNew: true }),
  P("p17", "츄르형 참치 간식 20개", "짜 먹는 촉촉 간식", 13900, "snack", ["cat"], "pouch", "lav", "14g × 20개", "짜서 바로 먹이는 크림 간식이에요. 처음 친해질 때 손으로 주기 좋아요.", { pick: true }),
  P("p18", "캣닢 쿠키", "바삭한 고양이 쿠키", 7900, "snack", ["cat"], "jar", "sage", "80g", "캣닢을 조금 넣어 구운 쿠키예요. 하루 몇 알만 주세요."),
  P("p19", "사과 칩", "토끼용 말린 사과", 6500, "snack", ["rabbit"], "jar", "rose", "50g", "사과만 얇게 말렸어요. 단맛이 있으니 가끔 한두 조각만 주세요."),
  P("p20", "연어 큐브", "고소한 생선 간식", 10500, "snack", ["dog", "cat"], "jar", "sand", "80g", "연어를 작은 네모로 잘라 말렸어요."),
  // 케어
  P("p3", "저자극 샴푸", "목욕 후 촉촉한 털 관리", 15000, "care", ["dog", "cat"], "bottle", "lav", "300ml", "향을 줄인 순한 샴푸예요. 거품을 충분히 헹궈 주세요.", { pick: true }),
  P("p21", "고양이 전용 샴푸", "물 목욕이 낯선 아이에게", 16500, "care", ["cat"], "bottle", "blue", "250ml", "거품이 빨리 헹궈지는 고양이 전용 샴푸예요."),
  P("p22", "슬리커 브러시", "엉킨 털을 부드럽게", 13000, "care", ["dog", "cat", "rabbit"], "brush", "sand", "1개", "끝이 둥근 핀이라 피부에 덜 닿아요. 털이 빠지는 철에 매일 써 주세요."),
  P("p23", "발톱 깎이", "손에 잘 잡히는 모양", 9500, "care", ["dog", "cat", "rabbit"], "clipper", "sage", "1개", "멈춤 막대가 있어 조금씩 자르기 쉬워요. 혈관이 보이는 곳 앞까지만 잘라 주세요."),
  P("p24", "귀 세정 티슈", "산책 후 귀 주변 닦기", 8900, "care", ["dog", "cat"], "pad", "blue", "50매", "물기 있는 티슈로 귀 바깥쪽을 닦아 주세요. 귀 안쪽 깊이는 넣지 마세요."),
  P("p25", "발 세정 폼", "산책 후 발 닦기", 11500, "care", ["dog"], "bottle", "sage", "150ml", "물 없이 거품으로 닦고 수건으로 말려 주세요.", { isNew: true }),
  P("p26", "토끼 털빗", "부드러운 빗살 빗", 8000, "care", ["rabbit"], "brush", "lav", "1개", "촘촘한 빗살로 털이 빠지는 철에 빠진 털을 모아 줘요."),
  // 용품
  P("p27", "배변 패드 100매", "넉넉한 흡수력", 21000, "goods", ["dog"], "pad", "sand", "45×60cm × 100매", "가장자리까지 흡수돼 새지 않아요.", { pick: true }),
  P("p28", "두부 모래", "가볍고 잘 뭉치는 모래", 15900, "goods", ["cat"], "bag", "sage", "7L", "변기에 버릴 수 있는 두부 모래예요. 먼지가 적어요."),
  P("p29", "도자기 식기", "무게감 있어 잘 안 밀림", 17000, "goods", ["dog", "cat"], "bowl", "rose", "지름 14cm", "바닥이 묵직해서 밥 먹다 밀리지 않아요. 식기세척기에 넣을 수 있어요."),
  P("p30", "자동 급수기", "늘 신선한 물", 32000, "goods", ["dog", "cat"], "bowl", "blue", "2L", "물이 천천히 돌아 신선하게 유지돼요. 필터는 한 달에 한 번 바꿔 주세요."),
  P("p31", "쿠션 방석", "포근한 낮잠 자리", 29000, "goods", ["dog", "cat"], "bed", "sand", "60×45cm", "커버를 벗겨 빨 수 있어요.", { pick: true }),
  P("p32", "산책 리드줄", "손에 편한 넓은 손잡이", 18500, "goods", ["dog"], "leash", "sage", "1.5m", "밤에도 보이는 반사 띠가 있어요."),
  P("p33", "가벼운 이동장", "병원 갈 때 편하게", 39000, "goods", ["cat", "rabbit"], "carrier", "lav", "소형", "위와 앞 두 곳으로 열려 아이를 넣고 꺼내기 쉬워요.", { isNew: true }),
  P("p34", "건초 급여기", "흘리지 않게 건초 담기", 14000, "goods", ["rabbit"], "hay", "blue", "1개", "케이지에 걸어 쓰는 건초 통이에요."),
  // 장난감
  P("p4", "플레이 토이", "실내 놀이 시간에", 12000, "toy", ["dog"], "ball", "blue", "1개", "굴리면 방향이 바뀌는 공이에요. 실내 놀이에 좋아요."),
  P("p35", "터그 로프", "함께 당기는 놀이", 9000, "toy", ["dog"], "rope", "sand", "40cm", "면 로프라 이가 닿아도 부드러워요. 풀린 실은 잘라 주세요."),
  P("p36", "낚싯대 장난감", "사냥 본능 깨우기", 7500, "toy", ["cat"], "wand", "lav", "막대 1개 + 깃털 2개", "흔들리는 깃털로 함께 놀아요. 놀이가 끝나면 아이 손이 닿지 않는 곳에 두세요.", { pick: true }),
  P("p37", "쥐돌이 3개", "혼자서도 신나게", 6000, "toy", ["cat"], "mouse", "rose", "3개", "가벼워서 툭 치면 멀리 굴러가요."),
  P("p38", "스크래처", "발톱 손질 놀이터", 15500, "toy", ["cat"], "scratcher", "sand", "48×24cm", "골판지를 뒤집어 양면으로 써요.", { isNew: true }),
  P("p39", "노즈워크 공", "간식 숨기고 찾기", 13500, "toy", ["dog"], "ball", "sage", "1개", "틈 사이에 간식을 넣어 두면 냄새로 찾아요."),
  P("p40", "토끼 씹기 볼", "버드나무로 엮은 공", 5500, "toy", ["rabbit"], "ball", "sand", "2개", "버드나무 가지로 엮은 공이에요. 굴리고 씹으며 놀아요."),
];

export function won(n: number) {
  return `₩${n.toLocaleString("ko-KR")}`;
}
