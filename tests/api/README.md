# 저장 기능 API 시험

건강 기록·일정·루틴·앨범·장바구니 API를 진짜 PostgreSQL에 연결해 시험합니다(로그인만 흉내 냄).

```
# 1) 빈 시험용 DB 준비 (pgcrypto 필요)
createdb pawtest && psql -d pawtest -c "CREATE EXTENSION pgcrypto;"
# 2) 실행 (vitest·pg는 프로젝트 밖에서 npx로 받아 씀)
TEST_PG_URL=postgres://user:pw@localhost:5432/pawtest npx -y -p vitest -p pg vitest run --config tests/api/vitest.config.mjs
```
시험마다 빈 DB에서 시작하세요(같은 메일 사용자를 만들기 때문).
