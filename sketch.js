// ==========================================
// 🎨 AI 상태 표시 및 애니메이션 제어 (p5.js)
// ==========================================

// --- 1. 상태 관련 변수 ---
let botState = 0; // 0: 대기/듣기, 1: 생각 중, 2: 말하기
let isListening = false;

// --- 2. 모핑(Morphing)을 위한 점(Vertex) 배열 ---
// 모든 도형은 부드러운 형태 변환을 위해 동일한 개수(30개)의 점으로 구성됩니다.
let circlePts = [], trianglePts = [], squarePts = [], starPts = [];
let currentPts = []; // 현재 화면에 그려지고 있는 점들의 위치

// --- 3. 색상 및 크기, 회전 변수 ---
let currentColor, targetColor;
let idleColor, listenColor, waitColor, speakColor;
let currentScale = 1.0, targetScale = 1.0;
let rotationAngle = 0;

// --- 4. 애니메이션 이징(Easing) 관련 변수 ---
let bounceTimer = 0;
let isWideState = false; // 사각형이 가로로 납작한지 여부
let startSquashX = 0, startSquashY = 0;
let targetSquashX = 0, targetSquashY = 0;
let currentSquashX = 0, currentSquashY = 0;
let currentDuration = 200; // 랜덤하게 변하는 트랜지션 시간 (ms)

// --- 5. 음성 인식(STT) 및 합성(TTS) 모듈 ---
let speechRec;
let speechTTS;
let mic;

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('canvas-container');
  
  // 상태별 색상 초기화
  idleColor = color('#34ae65');   // 대기 상태 (초록색)
  listenColor = color('#00a7ce'); // 듣기 상태 (파란색)
  waitColor = color('#e26964');   // 생각 중 상태 (빨간색)
  speakColor = color('#b88e00');  // 말하기 상태 (노란색)
  
  currentColor = idleColor;
  targetColor = idleColor;
  
  // 모핑을 위한 기본 도형 생성 (반지름 150)
  circlePts = getCirclePoints(150);
  trianglePts = getRadialPolygonPoints(3, 150, -HALF_PI); // 위쪽 꼭지점
  squarePts = getRadialPolygonPoints(4, 150, -Math.PI * 0.75); // 평평한 상단을 위한 오프셋 (-135도)
  starPts = getRadialStarPoints(15, 100, 150, -HALF_PI); // 15 꼭지점 별모양 (안쪽 100, 바깥쪽 150)
  
  // 초기 렌더링 점들을 원 형태로 세팅
  for(let i = 0; i < 120; i++) {
    currentPts.push(circlePts[i].copy());
  }

  // 마이크 오디오 입력 설정 (볼륨에 따른 애니메이션용)
  mic = new p5.AudioIn();
  mic.start();
  
  // 음성 인식 (STT) 설정
  speechRec = new p5.SpeechRec('ko-KR', gotSpeechResult);
  speechRec.continuous = false;
  speechRec.interimResults = false;
  speechRec.onEnd = () => {
    isListening = false;
    if (window.onSTTEnd) window.onSTTEnd();
  };
  
  // 음성 합성 (TTS) 설정
  speechTTS = new p5.Speech();
  speechTTS.setLang('ko-KR');
  speechTTS.onStart = () => { if (window.onTTSStart) window.onTTSStart(); };
  speechTTS.onEnd = () => { if (window.onTTSEnd) window.onTTSEnd(); };
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// 음성 인식이 완료되었을 때 호출되는 콜백
function gotSpeechResult() {
  if (speechRec.resultValue) {
    let text = speechRec.resultString;
    if (window.onSpeechResult) window.onSpeechResult(text);
  }
}

// 매 프레임마다 화면을 갱신하는 그리기 함수
function draw() {
  clear(); // 배경 투명하게 지우기
  
  updateStateLogic(); // 상태에 따른 목표(Target) 값 업데이트
  
  drawMorphingShape(); // 실제 캔버스에 도형 그리기
}


// ==================================================
// 🧩 모듈 1. 상태 업데이트 로직
// 상태(botState)에 따라 목표 형태, 색상, 크기, 회전을 결정합니다.
// ==================================================
function updateStateLogic() {
  let targetPts = circlePts;
  
  if (botState === 0) {
    // [상태 0] 대기 및 듣기 (IDLE / LISTENING)
    targetPts = circlePts;
    
    if (isListening) {
      targetPts = starPts; // 듣기 상태일 때 12 꼭지점 별모양
      targetColor = listenColor; // 파란색
      let vol = mic.getLevel();
      // 마이크 볼륨(vol)에 따라 0.4에서 최대 1.2배까지 크기가 반응하도록 매핑
      targetScale = constrain(0.4 + vol * 12.0, 0.4, 1.2);
    } else {
      targetColor = idleColor; // 초록색
      targetScale = 0.8; // 기본 대기 크기
    }
    rotationAngle = 0;
    
  } else if (botState === 1) {
    // [상태 1] 생각 중 (WAITING)
    targetPts = trianglePts;
    targetColor = waitColor;
    rotationAngle += 0.02; // 삼각형이 뱅글뱅글 돎
    targetScale = 0.8;
    
  } else if (botState === 2) {
    // [상태 2] 말하기 (SPEAKING)
    targetPts = squarePts;
    targetColor = speakColor;
    rotationAngle = 0;
    targetScale = 0.8;
    
    // 사각형 전용 바운스 애니메이션 처리
    updateSpeakingAnimation(); 
  }
  
  // 말하기 상태가 아닐 때는 찌그러짐(Squash) 값을 0으로 리셋하여 완벽한 도형으로 복귀
  if (botState !== 2) {
    currentSquashX = lerp(currentSquashX, 0, 0.2);
    currentSquashY = lerp(currentSquashY, 0, 0.2);
  }
  
  // 현재 색상과 크기를 목표값으로 부드럽게 보간(Lerp)
  currentColor = lerpColor(currentColor, targetColor, 0.1);
  currentScale = lerp(currentScale, targetScale, 0.15);
  
  // 현재 형태(currentPts)를 목표 형태(targetPts)로 부드럽게 이동(모핑)
  for (let i = 0; i < 120; i++) {
    currentPts[i].lerp(targetPts[i], 0.1);
  }
}

// ==================================================
// 🧩 모듈 2. 말하기(SPEAKING) 상태의 바운스 애니메이션
// 일정 주기마다 가로세로 비율을 무작위로 변경하며 쫀득하게 움직입니다.
// ==================================================
function updateSpeakingAnimation() {
  bounceTimer += deltaTime; // 프레임 간 경과 시간 누적
  
  // 지정된 랜덤 시간이 지나면 납작한 상태 <-> 길쭉한 상태 반전
  if (bounceTimer > currentDuration) {
    bounceTimer = 0;
    currentDuration = random(150, 300); // 150~300ms 사이의 새로운 무작위 속도 부여
    isWideState = !isWideState;
    
    startSquashX = targetSquashX;
    startSquashY = targetSquashY;
    
    if (isWideState) {
      // 납작한 사각형 (가로는 늘리고, 세로는 줄임)
      targetSquashX = random(0.2, 0.6);
      targetSquashY = random(-0.5, -0.2);
    } else {
      // 길쭉한 사각형 (가로는 줄이고, 세로는 늘림)
      targetSquashX = random(-0.5, -0.2);
      targetSquashY = random(0.2, 0.6);
    }
  }
  
  // 이징(Easing) 함수를 적용하여 자연스럽게 찌그러지도록 계산
  let t = constrain(bounceTimer / currentDuration, 0, 1);
  let easedT = easeInOutCubic(t);
  currentSquashX = lerp(startSquashX, targetSquashX, easedT);
  currentSquashY = lerp(startSquashY, targetSquashY, easedT);
}

// ==================================================
// 🧩 모듈 3. 실제 화면에 도형 그리기
// 계산된 모든 변수들을 조합하여 최종적으로 캔버스에 렌더링합니다.
// ==================================================
function drawMorphingShape() {
  push();
  translate(width / 2, height / 2); // 캔버스 정중앙을 기준점으로 설정
  rotate(rotationAngle);            // 애니메이션 회전각 적용
  scale(currentScale);              // 음압 등에 반응한 크기(스케일) 적용
  
  fill(currentColor);
  noStroke();
  
  beginShape();
  for (let i = 0; i < 120; i++) {
    let v = currentPts[i].copy();
    
    // 계산된 찌그러짐(Squash) 값을 각 정점(Vertex) 위치에 곱해줌
    v.x *= (1.0 + currentSquashX);
    v.y *= (1.0 + currentSquashY);
    
    vertex(v.x, v.y); // 화면에 정점 찍기
  }
  endShape(CLOSE);
  pop();
}


// ==================================================
// 🛠️ 도형 및 이징(Easing) 유틸리티 함수 모음
// ==================================================

// 120개의 점으로 구성된 원형 점 좌표 반환
function getCirclePoints(radius) {
  let pts = [];
  for(let i = 0; i < 120; i++) {
    let angle = map(i, 0, 120, 0, TWO_PI) - HALF_PI;
    pts.push(createVector(cos(angle) * radius, sin(angle) * radius));
  }
  return pts;
}

// 방사형(Radial) 다각형 점 좌표 반환: 각도가 고정된 상태에서 거리만 계산하여 꼬임 방지
function getRadialPolygonPoints(sides, radius, angleOffset = 0) {
  let pts = [];
  for (let i = 0; i < 120; i++) {
    let theta = map(i, 0, 120, 0, TWO_PI) - HALF_PI;
    let t = theta - angleOffset;
    t = (t % TWO_PI + TWO_PI) % TWO_PI;
    let slice = TWO_PI / sides;
    let p = t % slice;
    let r = (radius * cos(slice / 2)) / cos(p - slice / 2);
    pts.push(createVector(cos(theta) * r, sin(theta) * r));
  }
  return pts;
}

// 방사형(Radial) 별모양 점 좌표 반환: 꼬임 방지
function getRadialStarPoints(points, r1, r2, angleOffset = 0) {
  let pts = [];
  for (let i = 0; i < 120; i++) {
    let theta = map(i, 0, 120, 0, TWO_PI) - HALF_PI;
    let t = theta - angleOffset;
    t = (t % TWO_PI + TWO_PI) % TWO_PI;
    let slice = TWO_PI / (points * 2);
    let p = t % (slice * 2);
    
    // 대칭성을 이용해 각도를 [0, slice] 구간으로 접음
    if (p > slice) {
      p = slice * 2 - p;
    }
    
    let num = r2 * r1 * sin(slice);
    let den = (r2 - r1 * cos(slice)) * sin(p) + r1 * sin(slice) * cos(p);
    let r = num / den;
    pts.push(createVector(cos(theta) * r, sin(theta) * r));
  }
  return pts;
}

// 부드러운 움직임을 위한 스무스 이징(Easing) 공식
function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}


// ==================================================
// 📡 app.js와의 통신을 위한 전역 함수 노출 (API)
// ==================================================

// app.js에서 상태를 변경할 때 호출함
window.setBotState = function(state) {
  botState = state;
};

// 마이크 버튼 클릭 시 음성 인식을 시작함
window.startSTT = function() {
  if (!isListening) {
    userStartAudio(); // p5.js AudioContext 활성화 (보안 정책 대응)
    speechRec.start();
    isListening = true;
  }
};

// AI 답변 텍스트를 소리(TTS)로 출력함
window.playTTS = function(text) {
  speechTTS.speak(text);
};

// AI 답변 소리(TTS) 출력을 중단함
window.stopTTS = function() {
  if (speechTTS) {
    speechTTS.stop();
    // 브라우저의 speechSynthesis.cancel() 동작 직후 onEnd 콜백이 안정적으로 동작하지 않는 경우를 대비해
    // 수동으로 전역 봇 상태 복구 및 콜백을 호출합니다.
    if (window.onTTSEnd) {
      window.onTTSEnd();
    }
  }
};