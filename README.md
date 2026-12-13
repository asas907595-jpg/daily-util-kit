# 데일리툴킷 (DailyUtil Kit)

일상·직장에서 반복해서 쓰는 계산을 한 화면에 모은 정적 웹사이트입니다.
설치·회원가입·서버 없이 브라우저에서만 계산합니다.

- 배포 경로: `https://asas907595-jpg.github.io/daily-util-kit/`
- 모든 CSS/JS/내부 링크는 상대경로(`./`, `../`)라 서브패스와 커스텀 도메인 루트에서 모두 동작합니다.
- `404.html`을 제외한 모든 페이지에 애드센스 스크립트(`ca-pub-2724184968728867`)가 들어 있습니다.

## 구성

```
daily-util-kit/
├── index.html                  허브 (도구 검색·분류·가이드)
├── about / privacy / terms / contact.html
├── 404.html                    애드센스 미포함
├── tools/
│   ├── text-count.html         글자수·바이트·원고지
│   ├── dday.html               D-day·날짜·음력·기념일
│   ├── percent.html            퍼센트·할인·단가 비교
│   ├── unit-convert.html       평수·길이·무게·부피·온도
│   ├── leave-days.html         연차 발생일수·수당
│   └── age.html                만 나이·띠·별자리
├── guides/
│   ├── index.html
│   ├── text-byte-count.html
│   ├── unit-price-comparison.html
│   ├── apartment-area-pyeong.html
│   ├── annual-leave-calculation.html
│   ├── lunar-birthday-memorial.html
│   └── legal-age-2023.html
├── css/style.css               클린 화이트 + 인디고/바이올렛 툴박스 UI
├── js/
│   ├── site.js                 공통 UI (메뉴·검색·복사·포맷)
│   ├── lib/                    순수 계산 로직 (UMD: 브라우저 + Node)
│   └── tools/                  페이지별 DOM 바인딩
├── js/vendor/korean-lunar-calendar.min.js   MIT, 한국천문연구원 음양력 표
├── scripts/test.js             계산 로직 단위 테스트
├── scripts/validate.js         HTML 구조·상대경로·id 바인딩 검증
├── ads.txt · robots.txt · sitemap.xml · .nojekyll
```

## 로컬 확인

```bash
cd daily-util-kit
python3 -m http.server 8000
# http://localhost:8000/  (또는 /daily-util-kit/ 경로로 서브패스 확인)
```

## 검증

```bash
node scripts/test.js       # 계산 로직 단위 테스트 (118항목)
node scripts/smoke.js      # 페이지 스크립트 실행 스모크 테스트 (47항목)
node scripts/validate.js   # HTML 구조·링크·id 바인딩·sitemap 검증 (687항목)
```

- `test.js`: 글자수/바이트, 퍼센트·단가, 단위 환산, 날짜·나이, 연차, 음력 변환 (118개 항목)
- `smoke.js`: 실제 `tools/*.html`의 id·기본값으로 가짜 DOM을 만들어 각 페이지 스크립트를 실행하고, 화면에 표시되는 값까지 확인
- `validate.js`: 애드센스 스크립트, 상대경로, 중복 id, 폼 라벨, 페이지 스크립트가 참조하는 id 존재 여부, sitemap 일치, 가이드 본문 분량

## 계산 기준

| 도구 | 기준 |
|---|---|
| 연차 | 근로기준법 제60조 (1년 미만 월 1일 최대 11일, 1년 이상 15일, 3년 이상 2년마다 1일, 상한 25일) |
| 음력 | 한국천문연구원 음양력 표 (음력 1000-01-01 ~ 2050-11-18) |
| 평수 | 1평 = 400/121㎡ ≈ 3.305785㎡ |
| 바이트 | UTF-8 = TextEncoder, EUC-KR = ASCII 1바이트·그 외 2바이트 |
| 나이 | 2023-06-28 시행 만 나이 통일법 이후 기준 |

## 라이선스

사이트 코드와 문서: © 데일리툴킷.
`js/vendor/korean-lunar-calendar.min.js`는 MIT 라이선스(© 2022 Jinil Lee)이며, 전문은 같은 폴더의 `korean-lunar-calendar.LICENSE`에 있습니다.
