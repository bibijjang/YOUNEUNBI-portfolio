# YOUNEUNBI STUDIO — Portfolio

포토그래퍼 윤은비의 포트폴리오. 정적 HTML/CSS/JS, 빌드 없음.
GitHub Pages: https://bibijjang.github.io/YOUNEUNBI-portfolio/

## 구성

1. **Hero** — 사진 없이 타이포그래피만 (화이트 + 마젠타 + 레몬 포인트)
2. **Desktop** — 6개 카테고리 폴더 → 폴더 안 브랜드/행사 파일 → 브랜드 사진 뷰
3. **Contact** — 이메일 · 인스타그램 푸터 (레이트 카드 없음)

## 구조

```
index.html                    히어로 · 데스크톱 · 푸터 · 스테이지 · 라이트박스 마크업
assets/css/style.css          디자인 토큰(화이트/마젠타/레몬) · 폴더 아이콘 · 에디토리얼 플레이트
assets/js/app.js              archive.json 로딩 · 해시 라우팅 · 폴더/앨범 렌더 · 라이트박스
assets/data/archive.json      categories(6) + albums(14) + 프레임 279
assets/images/view/           뷰어용 1500px WebP
assets/images/thumb/          640px WebP (폴더 커버)
assets/fonts/                 Instrument Serif (woff2)
```

## 수정 방법

- 사진 교체: 같은 파일명으로 `assets/images/{view,thumb}/`에 넣고 `archive.json`의 `w`,`h`만 맞춥니다.
- 컬렉션 추가: `archive.json`의 `albums`에 항목 추가 후 `categories[].albums`에 id를 넣습니다.
- 폴더 구성: `categories` 배열의 `id`, `title`, `albums` 순서를 바꾸면 그대로 반영됩니다.
- 색/타입: `assets/css/style.css` 상단 `:root` 토큰만 수정합니다.

## 원칙

- 모든 사진은 원본 비율 그대로 (`object-fit: contain`, 크롭 없음). 클릭하면 라이트박스에서 전체 프레임 확대.
- 베이지 계열 색상 사용 금지. 화이트 · 마젠타가 메인, 레몬은 별·테이프·작은 포인트에만.
- 사진 출처: 윤은비 본인 촬영물 (youneunbi.myportfolio.com 에서 웹용 최적화). 무단 사용 및 재배포 금지.
