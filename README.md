# Tarot Trainer 2.0

Rider–Waite–Smith 타로 리딩을 직접 작성하는 정적 학습 앱입니다. 랜덤 실전, 집중 연습, 자유 리딩을 지원합니다. 연습 후 리딩을 복사하거나, 저장한 평가 지침을 더해 ChatGPT에 직접 붙여넣을 수 있습니다.

## 실행

```bash
npm ci
npm run dev
```

PC에서 [로컬 연습 화면](http://127.0.0.1:5175/)을 엽니다. 같은 Wi-Fi의 모바일에서 화면을 확인하려면 `npm exec -- vite --host 0.0.0.0 --port 5176 --strictPort`를 실행하고 `http://<PC_IP>:5176`에 접속합니다. LAN의 HTTP 주소에서 자동 복사가 제한되면 화면에 표시되는 텍스트를 복사합니다.

리딩과 평가 지침은 브라우저의 localStorage에 저장됩니다. 기존 기록을 이어 쓰려면 같은 브라우저와 주소(프로토콜·호스트·포트)를 유지합니다.

## 검증

```bash
npm run test:practice
npm run validate:cards
npm run validate:questions
npm run build
npm run preview
```

빌드 미리보기에서 PWA를 점검할 수 있습니다. 한 번 온라인으로 앱을 연 뒤 같은 주소에서 오프라인으로 다시 실행할 수 있습니다.

## Vercel 배포

기존 Vercel 프로젝트의 운영 브랜치와 도메인을 유지합니다. Framework Preset은 Vite, Build Command는 `npm run build`, Output Directory는 `dist`입니다. 앱 실행에 환경변수나 평가 서버가 필요하지 않습니다. 실제 도메인에서 새 빌드가 올라간 후 모바일 HTTPS 복사 및 설치된 PWA의 업데이트를 확인합니다.
