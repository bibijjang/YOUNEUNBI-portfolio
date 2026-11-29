# YOUNEUNBI STUDIO — Portfolio

포토그래퍼 윤은비의 포트폴리오. 정적 HTML/CSS/JS, 빌드 없음.
GitHub Pages: https://bibijjang.github.io/YOUNEUNBI-portfolio/

## 구성

1. **Hero** — 딥 마젠타 종이 질감 + 화이트 세리프 타이포 + 레몬 포인트 (사진 없음)
2. **The Books** — 양장 책자 표지 6권 (`FASHION SHOW` · `LOOKBOOK` · `EDITORIAL` · `COMMERCIAL` · `EVENT & POP-UP` · `GUEST`). 표지에는 번호와 책자 이름만. 3열(데스크톱) / 2열(태블릿·모바일, 360px까지 2열 유지)
3. **Reader** — 표지를 누르면 화이트 배경의 **세로 링 바인더**가 열림
   - 맨 위: 마젠타 표지 페이지(제목 + 챕터 썸네일 8칸)
   - 금속 링 4개
   - `CONTENTS` 목차 — 브랜드/행사명을 누르면 해당 챕터로 부드럽게 스크롤
   - 그 아래로 챕터가 위→아래로 계속 이어지고, 챕터 사이마다 링 4개
4. **Plates** — 폴라로이드 프레임(흰 테두리 + 하단 여백 프레임 번호) · 바인더 클립 · 레몬 테이프. 사진 클릭 시 원본 비율 확대(라이트박스)
5. **Contact** — 이메일 · 인스타그램 푸터 (레이트 카드 없음)

## 구조

```
index.html                    히어로 · 책장 · 링바인더 리더 · 라이트박스 마크업 + 링 SVG 정의
assets/css/style.css          디자인 토큰(마젠타/화이트/레몬) · 종이 질감 · 표지 · 폴라로이드 · 링 바인더
assets/js/app.js              archive.json 로딩 · 책장 렌더 · 챕터 플레이트 조판 · 목차 점프 · 라이트박스
assets/data/archive.json      books(6) → sections → chapters(38) → images(456)
assets/images/view/           라이트박스용 1500px WebP
assets/images/thumb/          표지·폴라로이드용 640px WebP
assets/fonts/                 Instrument Serif (woff2)
```

## 조판 규칙

- 사진은 원본 비율 유지, 크롭 0. 표지는 `object-fit: contain`, 본문은 `width:100%; height:auto`.
- 세로형(`h >= w`)과 가로형(`w > h`)은 같은 플레이트에 섞지 않음.
- 세로형은 폴더 버전의 에디토리얼 리듬을 그대로 반복: **단독 컷 → 2단 화보 → 3컷 스태거 → 2단 화보**,
  단독 컷은 한 장씩 걸러 **마젠타 페이지** 위에 놓임(넓은 여백 + 1컷). 남는 2컷은 스태거 2단.
- 가로형은 가로 전용: **단독 와이드 1컷** 또는 **상하 2단** 만. 세 번째 단독 컷은 마젠타 페이지.
- 폴라로이드 프레임 하단 여백에 브랜드명 + 프레임 번호, 흰 테두리에 살짝 기울기.
- 레몬 테이프는 사진 프레임 윗변 바깥 경계 위(`z-index` 상단)에 얹어 사진을 가리지 않음. 바인더 클립은 마젠타 단독 컷 모서리에.
- 본문에 설명 문구 없음 — 브랜드명 + 작은 번호만.

## 수정 방법

- 사진 교체: 같은 파일명으로 `assets/images/{view,thumb}/`에 넣고 `archive.json`의 `w`,`h`만 맞춥니다.
- 챕터 추가/이동: `archive.json`의 `chapters`에 항목을 넣고 `books[].sections[].chapters`에 id를 넣습니다.
- 색/타입: `assets/css/style.css` 상단 `:root` 토큰만 수정합니다.

## 원칙

- 베이지 계열 금지. 화이트 · 마젠타가 메인, 레몬은 별·테이프·포인트에만.
- 사진 출처: 윤은비 본인 촬영물 (youneunbi.myportfolio.com 에서 웹용 최적화). 무단 사용 및 재배포 금지.
