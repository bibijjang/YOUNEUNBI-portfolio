# YOUNEUNBI STUDIO — Portfolio (prototype)

포토그래퍼 윤은비의 포트폴리오 사이트 시안. 정적 HTML/CSS/JS, 빌드 없음.
GitHub Pages로 서빙: https://bibijjang.github.io/youneunbi-portfolio/

## 구조

```
index.html                 페이지 마크업 (히어로 · 스테이트먼트 · 아카이브 · 릴 · 프로세스 · 레이트 · 문의)
assets/css/style.css       디자인 시스템 (토큰 · 레이아웃 · 모션)
assets/js/app.js           아카이브 로딩 · 스크롤 루프(Lenis) · 앨범 오버레이 · 뷰어 · 라이트박스
assets/data/archive.json   14개 컬렉션, 279프레임, 히어로/카드/릴 큐레이션
assets/images/view/        뷰어용 1500px WebP
assets/images/thumb/       640px WebP (컨택트 시트 · 폴더 커버 · 카드 · 릴)
assets/images/hero/        히어로 배경 2000px WebP
assets/docs/               레이트 카드 PDF (룩북 · 행사)
assets/fonts/              Instrument Serif (woff2)
assets/js/vendor/          Lenis 1.1.18
```

## 수정 방법

- 사진 교체: 같은 파일명으로 `assets/images/{view,thumb}/`에 넣고 `archive.json`의 `w`,`h`만 맞춰주면 됩니다.
- 컬렉션 추가: `archive.json`의 `albums` 배열에 항목 추가 (`id, title, category, subtitle, note, cover, images[]`).
- 레이트: `index.html`의 `.rate` 섹션 표와 `assets/docs/` PDF를 함께 교체.
- 색/타입: `assets/css/style.css` 상단 `:root` 토큰만 수정.

## 이미지 출처

모든 사진은 윤은비 본인 촬영물이며 youneunbi.myportfolio.com 에서 웹용으로 최적화해 옮겼습니다.
무단 사용 및 재배포 금지.
