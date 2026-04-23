# 🧚‍♀️ 시아의 마법 왕국 대모험

초등 1~3학년 교육 RPG — 수학 · 국어 · 통합 · 한자

---

## 🚀 Vercel 배포 방법 (5분)

### 1단계 — GitHub에 올리기

```bash
# GitHub에서 새 repository 만들기 (이름 예: sia-game)
# 그 다음 터미널에서:

cd sia-game
git init
git add .
git commit -m "🧚 시아의 마법 왕국 첫 배포"
git branch -M main
git remote add origin https://github.com/[내-아이디]/sia-game.git
git push -u origin main
```

### 2단계 — Vercel에 배포

1. [vercel.com](https://vercel.com) 접속 → **GitHub으로 로그인**
2. **Add New Project** → 방금 만든 `sia-game` repository 선택
3. 설정은 **그대로** (Vite 자동 감지) → **Deploy** 클릭
4. 1~2분 후 `https://sia-game-xxx.vercel.app` URL 발급 ✅

---

## 💻 로컬 실행 방법

```bash
npm install
npm run dev
# http://localhost:5173 에서 실행
```

---

## 🎮 게임 특징

- **수학**: 구구단(2~9단) + 두 자리 덧뺄셈 집중 훈련
- **국어**: 어휘 + 독해 지문 혼합
- **통합**: 과학·생활 안전
- **한자**: 그림 한자(山水火…)부터 단계별
- **적응형 난이도**: 3번 연속 정답 → 자동 상승 / 2번 연속 오답 → 자동 하강
- **틀린 문제**: 유사 유형 자동 재출제
- **자동 저장**: localStorage (브라우저에 저장)
