import { ApiKeyManager } from './apiKeyManager.js';

document.addEventListener('DOMContentLoaded', () => {
  // --- UI Elements ---
  const settingsBtn = document.getElementById('settings-btn');
  const settingsModal = document.getElementById('settings-modal');
  const closeModalBtn = document.getElementById('close-modal-btn');
  
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMessages = document.getElementById('chat-messages');
  const chatSection = document.getElementById('chat-section');
  const chatToggleBtn = document.getElementById('chat-toggle-btn');
  const micBtn = document.getElementById('mic-btn');
  const stopTtsBtn = document.getElementById('stop-tts-btn');

  const keyForm = document.getElementById('key-form');
  const keyInput = document.getElementById('api-key-input');
  const keyError = document.getElementById('key-error');
  const keyStatus = document.getElementById('key-status');
  const keyMasked = document.getElementById('key-masked');
  const keyDeleteBtn = document.getElementById('key-delete');
  
  const modelSelect = document.getElementById('model-select');

  // --- Settings Modal Logic ---
  const openModal = () => settingsModal.classList.remove('hidden');
  const closeModal = () => settingsModal.classList.add('hidden');

  settingsBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeModal();
  });

  // --- API Key Management ---
  const updateKeyUI = () => {
    const { key, status } = ApiKeyManager.load('gemini');
    if (status === 'ok') {
      keyForm.hidden = true;
      keyStatus.hidden = false;
      keyMasked.textContent = ApiKeyManager.maskKey(key);
    } else {
      keyForm.hidden = false;
      keyStatus.hidden = true;
      if (status === 'expired') {
        keyError.textContent = 'API Key가 만료되었습니다. 다시 입력해 주세요.';
        keyError.hidden = false;
      }
    }
  };

  // Initialize API Key UI
  updateKeyUI();

  keyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const { ok, error } = ApiKeyManager.save(keyInput.value, 'gemini');
    if (ok) {
      keyInput.value = '';
      keyError.hidden = true;
      updateKeyUI();
    } else {
      keyError.textContent = error;
      keyError.hidden = false;
    }
  });

  keyDeleteBtn.addEventListener('click', () => {
    ApiKeyManager.clearKey();
    keyError.hidden = true;
    updateKeyUI();
  });

  // --- Model Selection Management ---
  const MODEL_STORAGE_KEY = 'selected_ai_model';
  const savedModel = localStorage.getItem(MODEL_STORAGE_KEY);
  if (savedModel) {
    modelSelect.value = savedModel;
  }

  modelSelect.addEventListener('change', (e) => {
    localStorage.setItem(MODEL_STORAGE_KEY, e.target.value);
  });

  // --- UI Toggles ---
  chatToggleBtn.addEventListener('click', () => {
    chatSection.classList.toggle('open');
    chatToggleBtn.classList.toggle('open');
  });

  micBtn.addEventListener('click', () => {
    // 마이크 클릭 시 기존 실행 중인 TTS가 있다면 즉시 중단
    if (window.stopTTS) {
      window.stopTTS();
    }
    if (window.startSTT) {
      window.startSTT();
      micBtn.classList.add('active');
    }
  });

  if (stopTtsBtn) {
    stopTtsBtn.addEventListener('click', () => {
      if (window.stopTTS) {
        window.stopTTS();
      }
    });
  }

  // --- P5.js Callbacks ---
  window.onSTTEnd = () => {
    micBtn.classList.remove('active');
  };

  window.onSpeechResult = (text) => {
    chatInput.value = text;
    // Automatically submit the form
    chatForm.dispatchEvent(new Event('submit'));
  };

  window.onTTSStart = () => {
    if (window.setBotState) window.setBotState(2); // SPEAKING
    if (micBtn) micBtn.classList.add('shift-left');
    if (stopTtsBtn) stopTtsBtn.classList.add('show');
  };

  window.onTTSEnd = () => {
    if (window.setBotState) window.setBotState(0); // IDLE
    if (micBtn) micBtn.classList.remove('shift-left');
    if (stopTtsBtn) stopTtsBtn.classList.remove('show');
  };

  // --- Chat UI Logic ---
  const addMessage = (text, sender) => {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');
    if (sender === 'user') {
      msgDiv.classList.add('user-message');
    } else if (sender === 'function') {
      msgDiv.classList.add('function-message');
    } else {
      msgDiv.classList.add('ai-message');
    }
    
    // Convert markdown to HTML and sanitize
    const rawHtml = marked.parse(text);
    const safeHtml = DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: ['p', 'ul', 'ol', 'li', 'strong', 'em', 'code', 'pre', 'br', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'],
      ALLOWED_ATTR: ['href', 'target', 'class'],
    });

    msgDiv.innerHTML = safeHtml;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  // --- Toast Notification ---
  const showToast = (htmlContent) => {
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toast-container';
      toastContainer.className = 'toast-container';
      document.body.appendChild(toastContainer);
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = htmlContent;
    
    toastContainer.appendChild(toast);
    
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });
    
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  };

  // --- Friendly Error Messages Helper ---
  const getFriendlyErrorMessage = (error) => {
    const msg = error.message ? error.message.toLowerCase() : '';
    const status = error.status;

    if (status === 429 || msg.includes('quota') || msg.includes('rate limit')) {
      return `⚠️ **API 호출 제한 초과 (Rate Limit)**\n\n무료 API 사용량 한도를 초과했습니다. 약 1분 뒤에 다시 시도해 주세요.`;
    }
    
    if (status === 400 || status === 403 || msg.includes('key') || msg.includes('invalid')) {
      return `🔑 **API 키 오류**\n\n입력된 Gemini API Key가 올바르지 않거나 활성화되지 않았습니다. 우측 하단의 **'API 설정'** 버튼을 클릭하여 키를 다시 확인하고 입력해 주세요.`;
    }
    
    if (status === 404 || msg.includes('model') || msg.includes('not found')) {
      return `🤖 **모델 오류**\n\n선택하신 AI 모델을 호출할 수 없거나 존재하지 않는 모델입니다. 'API 설정'에서 모델이 올바르게 지정되었는지 확인해 주세요.`;
    }
    
    if (msg.includes('fetch') || msg.includes('network') || msg.includes('failed to fetch')) {
      return `🌐 **네트워크 연결 오류**\n\n인터넷 연결이 원활하지 않거나 Google API 서버에 접속할 수 없습니다. 네트워크 상태를 확인해 주세요.`;
    }
    
    return `❌ **오류가 발생했습니다**\n\n문제가 지속되면 새로고침을 하거나 API 설정을 확인해 주세요.\n*(상세 정보: ${error.message || error})*`;
  };

  let chatHistory = [];

  const callGemini = async (contents) => {
    const selectedModel = modelSelect.value;
    const { key } = ApiKeyManager.load('gemini');
    if (!key) {
      throw new Error("API Key가 설정되지 않았습니다. API 설정을 먼저 완료해 주세요.");
    }
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${key}`;
    
    const declarations = (typeof AI_TOOLS !== 'undefined' ? AI_TOOLS : []).map(tool => tool.declaration);
    const payload = {
      contents: contents,
      tools: declarations.length > 0 ? [{ functionDeclarations: declarations }] : []
    };

    console.log(">> [Gemini API 요청]", { model: selectedModel, payload });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error(">> [Gemini API 에러]", errorData);
      const errorMessage = errorData.error?.message || "API 호출 오류가 발생했습니다.";
      const err = new Error(errorMessage);
      err.status = response.status;
      throw err;
    }

    const data = await response.json();
    console.log("<< [Gemini API 응답]", data);
    return data;
  };

  let isResponding = false;
  const sendBtn = document.getElementById('send-btn');

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isResponding) return;

    // 새로운 질문 전송 시 기존 실행 중인 TTS가 있다면 즉시 중단
    if (window.stopTTS) {
      window.stopTTS();
    }

    const text = chatInput.value.trim();
    if (!text) return;

    isResponding = true;
    chatInput.disabled = true;
    if (sendBtn) sendBtn.disabled = true;

    if (window.setBotState) window.setBotState(1); // WAITING

    addMessage(text, 'user');
    chatInput.value = '';

    // 로딩 메시지 추가
    const loadingMessageDiv = document.createElement('div');
    loadingMessageDiv.classList.add('message', 'ai-message');
    loadingMessageDiv.innerHTML = '<p><em>생각 중</em><span class="loading-dots"><span class="dot">.</span><span class="dot">.</span><span class="dot">.</span></span></p>';
    chatMessages.appendChild(loadingMessageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // 히스토리에 사용자 입력 추가
    chatHistory.push({
      role: 'user',
      parts: [{ text: text }]
    });

    try {
      let keepLooping = true;
      let loopCount = 0;
      const maxLoops = 5;

      while (keepLooping && loopCount < maxLoops) {
        loopCount++;
        console.log(`-- [루프 ${loopCount}] API 호출 시작 --`);
        const result = await callGemini(chatHistory);
        
        const candidate = result.candidates?.[0];
        if (!candidate) {
          throw new Error("응답을 받지 못했습니다.");
        }

        const modelContent = candidate.content;
        if (!modelContent || !modelContent.parts) {
          console.warn(">> [경고] 모델 응답에 parts가 없습니다. 루프를 종료합니다.", candidate);
          keepLooping = false;
          if (chatMessages.contains(loadingMessageDiv)) {
            chatMessages.removeChild(loadingMessageDiv);
          }
          addMessage("작업이 완료되었습니다.", 'ai');
          break;
        }

        // 히스토리에 모델 응답 추가
        chatHistory.push(modelContent);

        // 함수 호출이 있는지 확인
        const functionCalls = modelContent.parts.filter(part => part.functionCall);
        
        if (functionCalls.length > 0) {
          const functionResponseParts = [];
          
          for (const callPart of functionCalls) {
            const call = callPart.functionCall;
            const functionName = call.name;
            const args = call.args;
            
            console.log(`⚡ [Function Call 요청 수신]: 함수명 = ${functionName}`, { args });
            
            let functionResult = {};
            
            try {
              const matchedTool = (typeof AI_TOOLS !== 'undefined' ? AI_TOOLS : []).find(t => t.declaration.name === functionName);
              if (matchedTool && typeof matchedTool.handler === 'function') {
                // Format arguments for chat display
                let argsString = '';
                if (args && Object.keys(args).length > 0) {
                  argsString = Object.entries(args)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(', ');
                }
                addMessage(`\`${functionName}(${argsString})\``, 'function');

                functionResult = matchedTool.handler(args);
              } else {
                throw new Error(`${functionName} 함수에 대응하는 AI 도구 핸들러가 정의되어 있지 않습니다.`);
              }
            } catch (err) {
              console.error(`❌ [로컬 함수 실행 에러]`, err);
              functionResult = { success: false, error: err.message };
            }

            console.log(`✅ [Function 실행 결과]:`, functionResult);

            functionResponseParts.push({
              functionResponse: {
                name: functionName,
                response: functionResult
              }
            });
          }

          // 히스토리에 함수 응답 추가 - Gemini API 규칙 상 role은 'user'여야 합니다.
          chatHistory.push({
            role: 'user',
            parts: functionResponseParts
          });

          // 다음 루프를 돌아 Gemini에게 함수 실행 결과를 다시 전달
        } else {
          // 함수 호출이 없으면 루프를 종료하고 최종 텍스트 출력
          keepLooping = false;
          console.log(`-- [최종 응답 수신 완료] 루프를 종료합니다. --`);
          
          if (chatMessages.contains(loadingMessageDiv)) {
            chatMessages.removeChild(loadingMessageDiv);
          }

          const textPart = modelContent.parts.find(part => part.text);
          let responseText = "요청을 완료했습니다.";
          if (textPart) {
            responseText = textPart.text;
          }
          addMessage(responseText, 'ai');

          // Strip markdown/html and play TTS
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = marked.parse(responseText);
          const cleanText = tempDiv.textContent || tempDiv.innerText || "";
          
          if (window.playTTS) {
            window.playTTS(cleanText);
          } else {
            // fallback if TTS is disabled
            if (window.setBotState) window.setBotState(0);
          }
        }
      }
    } catch (error) {
      console.error(error);
      if (chatMessages.contains(loadingMessageDiv)) {
        chatMessages.removeChild(loadingMessageDiv);
      }
      const friendlyMsg = getFriendlyErrorMessage(error);
      addMessage(friendlyMsg, 'ai');
      
      // 채팅창이 닫혀있으면 좌측 상단에 토스트 팝업 띄우기
      if (!chatSection.classList.contains('open')) {
        const rawHtml = marked.parse(friendlyMsg);
        const safeHtml = DOMPurify.sanitize(rawHtml, {
          ALLOWED_TAGS: ['p', 'strong', 'em', 'br'],
        });
        showToast(safeHtml);
      }
      
      // 에러 발생 시 기본 대기(IDLE) 상태로 원복
      if (window.setBotState) window.setBotState(0);
    } finally {
      isResponding = false;
      chatInput.disabled = false;
      if (sendBtn) sendBtn.disabled = false;
      if (chatSection.classList.contains('open')) {
        chatInput.focus();
      }
    }
  });

});
