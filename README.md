# YOUNEUNBI STUDIO — Portfolio

포토그래퍼 윤은비의 포트폴리오. 정적 HTML/CSS/JS, 빌드 없음.
GitHub Pages: https://bibijjang.github.io/YOUNEUNBI-portfolio/

## 구성

1. **Hero** — 딥 마젠타 종이 질감 + 화이트 세리프 타이포 + 레몬 포인트 (사진 없음)
2. **The Books** — 양장 책자 표지 6권 (`FASHION SHOW` · `LOOKBOOK` · `EDITORIAL` · `COMMERCIAL` · `EVENT & POP-UP` · `GUEST`)
3. **Reader** — 표지를 누르면 CSS 3D로 표지가 넘어가며 책이 열림 → 첫 면 `CONTENTS` 목차 → 브랜드/행사 챕터만 화보처럼 펼침, 페이지 넘김(3D) · 모바일 스와이프
4. **Lightbox** — 사진 클릭 시 원본 비율 그대로 확대, 좌우 넘기기
5. **Contact** — 이메일 · 인스타그램 푸터 (레이트 카드 없음)

## 구조

```
index.html                    히어로 · 책장 · 리더(책자) · 라이트박스 마크업
assets/css/style.css          디자인 토큰(마젠타/화이트/레몬) · 종이 질감 · 표지 · 페이지 · 넘김 애니메이션
assets/js/app.js              archive.json 로딩 · 책장 렌더 · 페이지 조판(가로/세로 분리) · 3D 넘김 · 라이트박스
assets/data/archive.json      books(6) → sections → chapters(38) → images(456)
assets/images/view/           라이트박스용 1500px WebP
assets/images/thumb/          페이지·표지용 640px WebP
assets/fonts/                 Instrument Serif (woff2)
```

## 조판 규칙

- 모든 사진은 원본 비율 유지, 크롭 0 (자바스크립트가 칸 크기에 맞춰 인쇄물 크기를 정확히 계산).
- 세로형(`h >= w`)과 가로형(`w > h`)은 같은 페이지에 섞지 않음.
  - 세로형: 1컷 / 2컷 / 2×2 4컷
  - 가로형: 단독 와이드 1컷 / 상하 2단
- 레몬 마스킹테이프는 사진 위(z-index)에서 사진 윗변 경계에 걸쳐 붙음.

## 수정 방법

- 사진 교체: 같은 파일명으로 `assets/images/{view,thumb}/`에 넣고 `archive.json`의 `w`,`h`만 맞춥니다.
- 챕터 추가/이동: `archive.json`의 `chapters`에 항목을 넣고 `books[].sections[].chapters`에 id를 넣습니다.
- 색/타입: `assets/css/style.css` 상단 `:root` 토큰만 수정합니다.

## 원칙

- 베이지 계열 금지. 화이트 · 마젠타가 메인, 레몬은 별·테이프·포인트에만.
- 사진 출처: 윤은비 본인 촬영물 (youneunbi.myportfolio.com 에서 웹용 최적화). 무단 사용 및 재배포 금지.
