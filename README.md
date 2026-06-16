# 🎙️ 나만의 음성 인터페이스 AI 어시스턴트 만들기

이 프로젝트는 거대 언어 모델(LLM)과 Web Speech API(음성 인식 및 합성), 그리고 크리에이티브 코딩 프레임워크인 **p5.js**를 결합하여, **나만의 개성과 목소리를 가진 AI 어시스턴트**를 직접 디자인하고 개발해 볼 수 있는 교육용 템플릿입니다.

---

## 🎯 이번 실습의 두 가지 주요 목표

이번 실습에서는 다음 두 가지 핵심 영역을 직접 수정하여, 세상에 하나뿐인 나만의 AI 비서를 완성해 봅니다.

1. **System Instructions 설정**: AI에게 특정한 페르소나(말투, 성격, 태도) 부여하기
2. **p5.js 애니메이션 디자인**: AI의 각 상태(대기, 추론, 응답)에 맞춰 반응하는 인터랙티브 그래픽 커스텀하기

---

## 📂 파일 구조 및 역할

프로젝트는 역할별로 분리되어 있어, 학생들은 자신들이 다루는 영역만 집중해서 편집할 수 있습니다.

* **`index.html`**: 웹 어플리케이션의 뼈대(마크업) 및 p5.js 등 라이브러리를 연결합니다.
* **`sketch.js`**: **[핵심 실습 영역 2]** p5.js 코드로 AI의 시각적 상태(대기, 듣기, 생각, 말하기) 그래픽을 그리는 파일입니다.
* **`core/app.js`**: **[핵심 실습 영역 1]** AI 통신 로직, STT/TTS 제어 및 AI의 페르소나를 결정하는 시스템 프롬프트가 작성되는 파일입니다.
* **`style.css`**: 화면 레이아웃과 UI 스타일을 설정합니다.

---

## 🛠️ 실습 과제 1: AI 페르소나 (성격/말투) 부여하기

AI가 단순한 기계처럼 딱딱하게 답변하지 않고, 내가 원하는 특별한 성격(예: 츤데레 고양이, 사극 톤의 조선 시대 선비, 까칠한 천재 해커 등)을 가지도록 만들 수 있습니다.

**`core/app.js`** 파일을 열고 `callGemini` 함수 내부의 `payload` 객체를 찾아 수정하세요. (약 203번째 줄 근처)

### [수정 전 예시]
```javascript
    const payload = {
      contents: contents,
      tools: declarations.length > 0 ? [{ functionDeclarations: declarations }] : []
    };
```

### [수정 후 예시 (systemInstruction 추가)]
```javascript
    const payload = {
      // ⬇️ 시스템 지시문(systemInstruction)을 새로 추가합니다.
      systemInstruction: {
        parts: [{
          text: "너는 우주에서 온 천재 외계인 '조르그'야. 인간의 기술을 신기해하며, 모든 문장 끝에 '삐리릭!'을 붙여서 대답해줘."
        }]
      },
      contents: contents,
      tools: declarations.length > 0 ? [{ functionDeclarations: declarations }] : []
    };
```
> **Tip:** System Instruction(시스템 지시문)은 AI 모델의 뇌리에 깊게 박히는 최상위 규칙입니다. 성격은 물론, 금지할 행동이나 주로 다루어야 할 주제 등을 구체적으로 적어줄수록 더 실감 나는 어시스턴트가 됩니다!

---

## 🎨 실습 과제 2: 상태별 애니메이션(시각 피드백) 디자인하기

현재 이 템플릿의 AI 어시스턴트는 시각적으로 **4가지 주요 상태**를 가집니다.
* **대기 (IDLE)**: 마이크가 꺼져있고 아무 동작도 하지 않는 기본 상태 (초록색 원)
* **듣기 (LISTENING)**: 마이크가 켜져 사용자의 목소리를 인식하며 음압에 따라 반응하는 상태 (파란색 원)
* **생각 (WAITING)**: 사용자의 질문을 AI 모델 서버로 보내고 답변을 기다리는 추론 상태 (회전하는 빨간색 삼각형)
* **말하기 (SPEAKING)**: AI가 답변을 음성(TTS)으로 출력하며 모양이 변하는 상태 (바운스 되는 노란색 사각형)

**`sketch.js`** 파일을 열어서 `draw()` 함수 내부의 상태 기계(State Machine) 로직을 찾아 이 4가지 상태에 맞춰 그려지는 도형, 색상, 움직임을 자유롭게 디자인해보세요!

### [상태 로직 확인하기]
```javascript
  // sketch.js 내부의 상태 체크 부분
  if (botState === 0) {
    targetPts = circlePts;
    
    if (isListening) {
      // 1. 듣기 (LISTENING) 상태의 디자인
      targetColor = listenColor; // 파란색
      // 마이크 볼륨(vol)에 따라 크기가 커지는 애니메이션
    } else {
      // 2. 대기 (IDLE) 상태의 디자인
      targetColor = idleColor; // 초록색
    }

  } else if (botState === 1) {
    // 3. 생각 (WAITING) 상태의 디자인
    targetPts = trianglePts;
    targetColor = waitColor; // 빨간색
    rotationAngle += 0.02; // 뱅글뱅글 도는 애니메이션

  } else if (botState === 2) {
    // 4. 말하기 (SPEAKING) 상태의 디자인
    targetPts = squarePts;
    targetColor = speakColor; // 노란색
    // 바운스 이징으로 가로세로로 납작해지는 애니메이션
  }
```

> **도전 과제:**
> 단순한 원/삼각형/사각형의 모핑(Morphing) 효과를 넘어서, 나만의 개성이 묻어나는 **완전히 새로운 그래픽 요소**를 도입해 보세요.
> - 눈동자가 마우스를 따라다니는 얼굴 만들기
> - 생각 중일 때(`botState === 1`) 입자가 무작위로 날아다니는 파티클 시스템 만들기
> - 말할 때 음성 스펙트럼처럼 선들이 진동하는 이퀄라이저 디자인하기

---

## 💡 개발 시 꿀팁 (바이브 코딩)

막히는 부분이 있거나 복잡한 애니메이션 수학 공식을 적용하고 싶다면, 외부 AI 챗봇(ChatGPT, Claude, Gemini 등)에게 **이 `README.md` 가이드를 먼저 읽히거나 참조하라고 한 뒤** 자연어로 대화를 시도하세요. (이를 '바이브 코딩'이라고 부릅니다.)

> **프롬프트 예시:**
> *"이 프로젝트의 `README.md` 실습 과제 2번을 참고해서 내 `sketch.js` 파일을 수정해줘. `botState === 1`(생각 중)일 때, 현재의 삼각형 회전 애니메이션 대신 여러 개의 작은 톱니바퀴들이 서로 맞물려 돌아가는 애니메이션으로 새로 짜줄래?"*

이처럼 AI와 협력하면 복잡한 수학 공식이나 로직을 직접 짜지 않아도, 여러분의 창의적인 디자인 아이디어를 코드로 쉽게 구현할 수 있습니다! 화이팅! 🚀

---

## ⚠️ API 모델 관리 및 최신화

Google Gemini API는 신규 모델이 주기적으로 출시되고, 구형 모델은 지원이 종료(Deprecation)됩니다. 모델 미지원으로 인한 애플리케이션의 작동 오류를 방지하기 위해 정기적인 모델 최신화 작업이 필요합니다.

### 1. 기본 런타임 모델 변경 방법
이 프로젝트는 사용자가 환경설정에서 모델을 바꾸기 전, 혹은 브라우저 로컬 저장소에 모델 설정이 없을 때 기본적으로 호출되는 **기본 런타임 모델**을 다음과 같이 설정하고 있습니다.
* **수정 대상 파일:** [index.html](file:///Users/turtlefingers/work/한국예술종합학교/2026/examples/speech-ai-template/index.html)
* **수정 위치 및 방법:** `<select id="model-select">` 엘리먼트 내부의 `<option>` 목록 중 기본값으로 지정할 모델에 `selected` 속성을 부여합니다.
  ```html
  <!-- 예: gemini-2.5-flash-lite 모델을 기본으로 설정할 경우 -->
  <option value="gemini-2.5-flash-lite" selected>gemini-2.5-flash-lite (안정 버전 경량형)</option>
  ```

### 2. UI 모델 선택 리스트 최신화
사용자가 우측 하단의 **'API 설정'** 모달 창에서 선택할 수 있는 모델 목록을 추가하거나 교체하고자 할 때 아래 파일을 수정해야 합니다.
* **수정 대상 파일:** [index.html](file:///Users/turtlefingers/work/한국예술종합학교/2026/examples/speech-ai-template/index.html)
* **수정 위치:** 약 73~77번째 줄 주변의 `<select id="model-select">` 엘리먼트 내부에 존재하지 않거나 단종되는 모델의 `<option>`을 지우고 최신 모델 명세를 추가합니다.
  ```html
  <select id="model-select">
    <option value="새로운-모델명" selected>새로운 모델 설명</option>
    <!-- 기존 구형 모델 제거 및 신규 모델 추가 -->
  </select>
  ```
  *(참고: 사용자가 선택한 모델은 브라우저의 `localStorage`('selected_ai_model' 키)에 저장되어 이후 접속 시에도 유지되며, [core/app.js](file:///Users/turtlefingers/work/한국예술종합학교/2026/examples/speech-ai-template/core/app.js)의 `callGemini` 함수에서 `modelSelect.value` 값을 통해 API 요청에 동적으로 반영됩니다.)*

### 3. 공식 모델 정보 모니터링
현재 지원되는 공식 Gemini API 모델 명세 및 수명 주기(Deprecation 일정 등)는 Google AI Studio 공식 문서를 통해 확인할 수 있습니다.
* **공식 모델 안내 문서:** [Google AI Studio 공식 모델 가이드](https://ai.google.dev/gemini-api/docs/models/gemini)