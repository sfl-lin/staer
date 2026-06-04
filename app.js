// ==========================================
// 學生紅綠燈情境思考 App - 核心邏輯 (30座號 & 班級儲存 & NKNU Block 生成版)
// ==========================================

// --- 全局狀態管理 ---
let appState = {
  currentClass: '601',    // 當前班級 (例如 601, 602...)
  currentMode: 'student', // 'student' | 'teacher'
  selectedTeam: 1,        // 當前選中的座號 (1 to 30)
  currentTask: 'task1',   // 當前任務 ('task1' | 'task2')
  
  // 存放所有學生的答案流程 (動態載入特定班級)
  submissions: {},
  
  // 正在被模擬器執行的邏輯
  activeSimulationData: {
    task1: [],
    task2: []
  },
  activeSimulationName: "自訂邏輯",
  
  // 實體按鈕按下狀態
  isButtonPressed: false
};

// --- 任務導引文字定義 ---
const taskGuides = {
  task1: `<strong>🎯 任務一：如何讓小綠人動起來的呢？</strong><br>
          在日常生活中，我們需要過馬路時會按下按鈕。請設計：當<strong>按下按鈕</strong>時，我們該讓<strong>小綠人做什麼動作</strong>？並且你這麼設計的<strong>思考理由</strong>是什麼？`,
  task2: `<strong>📢 任務二：如何透過教具模擬出小綠人停著的同時發出警示音呢？</strong><br>
          結合任務一的脈絡，當行人<strong>放開按鈕</strong>（代表時間結束或無人按壓）時，我們應如何讓小綠人<strong>停下</strong>，並且<strong>同時發出警示音</strong>提醒行人不能過馬路？請組裝你的思考流程。`
};

// --- 預設模擬組數據 (教師展示用) ---
const presetSubmissions = {
  1: {
    name: "1 號學生 (思考正確組)",
    task1: [
      { type: "trigger", value: "press", label: "當按下按鈕 時" },
      { type: "action", value: "walk", label: "小綠人開始走路 🏃‍♂️" },
      { type: "reason", value: "walk-ok", label: "提示行人可以過馬路" }
    ],
    task2: [
      { type: "trigger", value: "release", label: "當放開按鈕 時" },
      { type: "action", value: "stop", label: "小綠人靜止站立 🛑" },
      { type: "action", value: "red", label: "顯示紅燈 🔴" },
      { type: "action", value: "beep", label: "蜂鳴器發出警示音 🔊" },
      { type: "reason", value: "stop-warning", label: "警告目前不能通過" }
    ]
  },
  2: {
    name: "2 號學生 (動作顛倒組 - 常見錯誤)",
    task1: [
      { type: "trigger", value: "press", label: "當按下按鈕 時" },
      { type: "action", value: "stop", label: "小綠人靜止站立 🛑" },
      { type: "action", value: "beep", label: "蜂鳴器發出警示音 🔊" }
    ],
    task2: [
      { type: "trigger", value: "release", label: "當放開按鈕 時" },
      { type: "action", value: "walk", label: "小綠人開始走路 🏃‍♂️" }
    ]
  },
  3: {
    name: "3 號學生 (忘了加動作組 - 只有邏輯)",
    task1: [
      { type: "trigger", value: "press", label: "當按下按鈕 時" },
      { type: "reason", value: "walk-ok", label: "提示行人可以過馬路" }
    ],
    task2: [
      { type: "trigger", value: "release", label: "當放開按鈕 時" },
      { type: "action", value: "beep", label: "蜂鳴器發出警示音 🔊" },
      { type: "reason", value: "safety", label: "為維護行人過馬路的安全" }
    ]
  },
  4: {
    name: "4 號學生 (忘記放觸發組)",
    task1: [
      { type: "action", value: "walk", label: "小綠人開始走路 🏃‍♂️" },
      { type: "reason", value: "walk-ok", label: "提示行人可以過馬路" }
    ],
    task2: [
      { type: "action", value: "stop", label: "小綠人靜止站立 🛑" },
      { type: "action", value: "beep", label: "蜂鳴器發出警示音 🔊" }
    ]
  },
  5: {
    name: "5 號學生 (安全守護組)",
    task1: [
      { type: "trigger", value: "press", label: "當按下按鈕 時" },
      { type: "action", value: "walk", label: "小綠人開始走路 🏃‍♂️" },
      { type: "action", value: "mute", label: "蜂鳴器保持靜音 🔇" }
    ],
    task2: [
      { type: "trigger", value: "release", label: "當放開按鈕 時" },
      { type: "action", value: "stop", label: "小綠人靜止站立 🛑" },
      { type: "action", value: "beep", label: "蜂鳴器發出警示音 🔊" },
      { type: "action", value: "red", label: "顯示紅燈 🔴" },
      { type: "reason", value: "safety", label: "為維護行人過馬路的安全" }
    ]
  }
};

// --- 初始化程序 ---
document.addEventListener('DOMContentLoaded', () => {
  initSubmissions();
  renderTeamGrid();
  updateTaskView();
  setupEventListeners();
  
  // 預設將模擬器載入為當前編輯組別
  loadActiveSimulationToCurrentTeam();
  resetHardwareToDefault();
});

// --- 初始化儲存數據 (依班級區分) ---
function initSubmissions() {
  const storageKey = `traffic_light_submissions_${appState.currentClass}`;
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    appState.submissions = JSON.parse(saved);
  } else {
    // 初始化 30 個學生座號為空數據
    appState.submissions = {};
    for (let i = 1; i <= 30; i++) {
      appState.submissions[i] = {
        name: `${i} 號學生`,
        task1: [],
        task2: []
      };
    }
    saveSubmissionsToStorage();
  }
}

function saveSubmissionsToStorage() {
  const storageKey = `traffic_light_submissions_${appState.currentClass}`;
  localStorage.setItem(storageKey, JSON.stringify(appState.submissions));
}

// --- 渲染 1 ~ 30 號學生選擇按鈕 ---
function renderTeamGrid() {
  const grid = document.getElementById('team-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= 30; i++) {
    const btn = document.createElement('button');
    btn.className = `team-btn ${appState.selectedTeam === i ? 'active' : ''}`;
    btn.textContent = `${i} 號`;
    btn.addEventListener('click', () => selectTeam(i));
    grid.appendChild(btn);
  }
}

// --- 切換選中座號 ---
function selectTeam(teamNum) {
  appState.selectedTeam = teamNum;
  
  // 更新 UI 選取狀態
  document.querySelectorAll('.team-btn').forEach((btn) => {
    if (parseInt(btn.textContent) === teamNum) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
  
  // 載入該座號的積木白板
  renderWhiteboard();
  
  // 同步更新模擬器目標
  loadActiveSimulationToCurrentTeam();
  
  // 更新 NKNU Block
  updateNKNUBlockCode();
  
  showToast(`📋 已切換至 ${teamNum} 號學生的白板`, '👥');
}

// --- 更新任務切換檢視 ---
function updateTaskView() {
  document.getElementById('task-guide').innerHTML = taskGuides[appState.currentTask];
  renderWhiteboard();
  updateNKNUBlockCode();
}

// --- 渲染白板中的積木卡片 ---
function renderWhiteboard() {
  const canvas = document.getElementById('whiteboard-canvas');
  canvas.innerHTML = '';
  
  const currentList = appState.submissions[appState.selectedTeam][appState.currentTask] || [];
  
  currentList.forEach((block, index) => {
    const blockEl = document.createElement('div');
    let typeClass = 'block-trigger';
    if (block.type === 'action') typeClass = 'block-action';
    if (block.type === 'reason') typeClass = 'block-reason';
    
    blockEl.className = `logic-block ${typeClass}`;
    blockEl.innerHTML = `
      ${block.label}
      <span class="block-delete-btn" data-index="${index}">✕</span>
    `;
    
    blockEl.querySelector('.block-delete-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      removeBlock(index);
    });
    
    canvas.appendChild(blockEl);
  });
}

// --- 新增積木卡片 ---
function addBlock(type, value, label) {
  const currentList = appState.submissions[appState.selectedTeam][appState.currentTask];
  
  if (currentList.length >= 8) {
    showToast('⚠️ 白板已滿，請先刪除部分積木再新增！', '❌');
    return;
  }
  
  currentList.push({ type, value, label });
  renderWhiteboard();
  
  loadActiveSimulationToCurrentTeam();
  updateNKNUBlockCode();
  triggerHapticFeedback();
}

// --- 移除積木卡片 ---
function removeBlock(index) {
  const currentList = appState.submissions[appState.selectedTeam][appState.currentTask];
  currentList.splice(index, 1);
  renderWhiteboard();
  
  loadActiveSimulationToCurrentTeam();
  updateNKNUBlockCode();
}

// --- 清空當前白板 ---
function clearWhiteboard() {
  appState.submissions[appState.selectedTeam][appState.currentTask] = [];
  renderWhiteboard();
  loadActiveSimulationToCurrentTeam();
  updateNKNUBlockCode();
  showToast('🧹 已清空當前任務的思考白板！', '🗑️');
}

// --- 提交白板資料 ---
function submitWhiteboard() {
  saveSubmissionsToStorage();
  showToast(`🎉 ${appState.currentClass} 班 ${appState.selectedTeam} 號的思考白板已成功儲存！`, '🚀');
  
  if (appState.currentMode === 'teacher') {
    updateTeacherDashboard();
  }
}

// --- 輕觸回饋 ---
function triggerHapticFeedback() {
  if (navigator.vibrate) {
    navigator.vibrate(15);
  }
}

// ==========================================
// 🧩 NKNU BLOCK 程式碼轉換引擎
// ==========================================
function generateNKNUBlockCode() {
  const currentStudent = appState.submissions[appState.selectedTeam];
  const task1Blocks = currentStudent.task1 || [];
  const task2Blocks = currentStudent.task2 || [];
  
  // Combine all student blocks
  const combined = [...task1Blocks, ...task2Blocks];
  
  // Find actions for press (按鈕 = 0) and release (按鈕 = 1)
  const getActions = (triggerVal) => {
    let active = false;
    const actions = [];
    for (let b of combined) {
      if (b.type === 'trigger') {
        active = (b.value === triggerVal);
      } else if (b.type === 'action' && active) {
        actions.push(b.value);
      }
    }
    return actions;
  };
  
  const pressActions = getActions('press');
  const releaseActions = getActions('release');
  
  let code = `// ==========================================\n`;
  code += `// 🟢 NKNU Block 圖形積木對照 (適用於 ESP32 主控板)\n`;
  code += `// 🏫 班級: ${appState.currentClass} | 👤 座號: ${appState.selectedTeam} 號\n`;
  code += `// ==========================================\n\n`;
  
  code += `【 🔌 實體接線對照 】\n`;
  code += ` ├─ 🔘 行人按鈕 ➡️ 讀取數位腳位 [ 7 ] (設定為 INPUT_PULLUP)\n`;
  code += ` ├─ 📢 警示蜂鳴器 ➡️ 連接數位腳位 [ 8 ]\n`;
  code += ` └─ 🖼️ MAX7219 8*8LED矩陣 ➡️ [ DIN 12, CS 10, CLK 11 ]\n\n`;
  
  code += `【 🧱 NKNU Block 視覺積木對應結構 】\n\n`;
  code += `當 🚩 被點擊\n`;
  code += `重複無限制\n`;
  code += `  ├─ 變數 [ 按鈕 ] 設為 [ 讀取數位腳位 7 ] [ INPUT_PULLUP ]\n`;
  code += `  └─ 如果 ⟨ [ 按鈕 ] = 1 ⟩ 那麼  // (當放開按鈕時)\n`;
  
  // 放開按鈕的對應動作 (按鈕=1)
  if (releaseActions.length === 0) {
    code += `       ├─ [ ⚠️ 尚未在白板拼入放開動作 ]\n`;
  } else {
    releaseActions.forEach(act => {
      if (act === 'walk') {
        code += `       ├─ 設MAX7219 8*8LED矩陣 [ 走路圖案 🏃 ] (DIN 12, CS 10, CLK 11)\n`;
        code += `       ├─ 等待 0.2 秒\n`;
      } else if (act === 'stop') {
        code += `       ├─ 設MAX7219 8*8LED矩陣 [ 靜止圖案 🧍 ] (DIN 12, CS 10, CLK 11)\n`;
      } else if (act === 'red') {
        code += `       ├─ 設MAX7219 8*8LED矩陣 [ 紅燈/禁止圖案 ❌ ] (DIN 12, CS 10, CLK 11)\n`;
      } else if (act === 'beep') {
        code += `       ├─ 蜂鳴器在腳位 8 播放音調，頻率為 La, 440，時間為 500 ms 直到播完\n`;
        code += `       ├─ 設定數位腳位 8 輸出為 高電位(1)  // 避免蜂鳴器發燙\n`;
        code += `       ├─ 等待 0.1 秒\n`;
      } else if (act === 'mute') {
        code += `       ├─ 設定數位腳位 8 輸出為 高電位(1)  // 關閉蜂鳴器\n`;
      }
    });
  }
  
  code += `  └─ 否則  // (當按鈕 = 0，被按下時)\n`;
  
  // 按下按鈕的對應動作 (按鈕=0)
  if (pressActions.length === 0) {
    code += `       └─ [ ⚠️ 尚未在白板拼入按下動作 ]\n`;
  } else {
    pressActions.forEach(act => {
      if (act === 'walk') {
        code += `       ├─ 設MAX7219 8*8LED矩陣 [ 走路圖案 🏃 ] (DIN 12, CS 10, CLK 11)\n`;
        code += `       ├─ 等待 0.2 秒\n`;
      } else if (act === 'stop') {
        code += `       ├─ 設MAX7219 8*8LED矩陣 [ 靜止圖案 🧍 ] (DIN 12, CS 10, CLK 11)\n`;
      } else if (act === 'red') {
        code += `       ├─ 設MAX7219 8*8LED矩陣 [ 紅燈/禁止圖案 ❌ ] (DIN 12, CS 10, CLK 11)\n`;
      } else if (act === 'beep') {
        code += `       ├─ 蜂鳴器在腳位 8 播放音調，頻率為 La, 440，時間為 500 ms 直到播完\n`;
        code += `       ├─ 設定數位腳位 8 輸出為 高電位(1)  // 避免蜂鳴器發燙\n`;
        code += `       ├─ 等待 0.1 秒\n`;
      } else if (act === 'mute') {
        code += `       ├─ 設定數位腳位 8 輸出為 高電位(1)  // 關閉蜂鳴器\n`;
      }
    });
  }
  
  // 思考理由提示
  const currentStudentData = appState.submissions[appState.selectedTeam];
  const combinedReasons = [...currentStudentData.task1, ...currentStudentData.task2]
    .filter(b => b.type === 'reason');
  if (combinedReasons.length > 0) {
    code += `\n【 💬 學生思考備忘 】\n`;
    combinedReasons.forEach(r => {
      code += ` 💡 理由：${r.label}\n`;
    });
  }
  
  return code;
}

// 更新畫面上的 NKNU Block 對照文字
function updateNKNUBlockCode() {
  const contentEl = document.getElementById('nknu-block-content');
  if (contentEl) {
    contentEl.textContent = generateNKNUBlockCode();
  }
}

// ==========================================
// 🔊 WEB AUDIO API 警告音產生器
// ==========================================
let audioCtx = null;
let beepInterval = null;

function startBeeping() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (beepInterval) return;
    
    document.getElementById('virtual-speaker').classList.add('beeping');
    
    beepInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'suspended') return;
      
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(950, audioCtx.currentTime); 
      
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.25, audioCtx.currentTime + 0.02);
      gainNode.gain.setValueAtTime(0.25, audioCtx.currentTime + 0.12);
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
      
      osc.start();
      osc.stop(audioCtx.currentTime + 0.16);
    }, 300);
  } catch (e) {
    console.warn("音訊播放受瀏覽器政策限制或不支援:", e);
  }
}

function stopBeeping() {
  if (beepInterval) {
    clearInterval(beepInterval);
    beepInterval = null;
  }
  document.getElementById('virtual-speaker').classList.remove('beeping');
}

// ==========================================
// 🔌 模擬器解析與執行引擎
// ==========================================
function loadActiveSimulationToCurrentTeam() {
  const currentTeamObj = appState.submissions[appState.selectedTeam];
  appState.activeSimulationData = {
    task1: JSON.parse(JSON.stringify(currentTeamObj.task1)),
    task2: JSON.parse(JSON.stringify(currentTeamObj.task2))
  };
  appState.activeSimulationName = `${appState.selectedTeam} 號的邏輯`;
  
  const nameEl = document.getElementById('sim-current-name');
  if (nameEl) nameEl.textContent = appState.activeSimulationName;
}

function loadSimulationFromObject(teamName, task1Data, task2Data) {
  appState.activeSimulationData = {
    task1: JSON.parse(JSON.stringify(task1Data)),
    task2: JSON.parse(JSON.stringify(task2Data))
  };
  appState.activeSimulationName = teamName;
  
  const statusBar = document.getElementById('sim-status-bar');
  const nameEl = document.getElementById('sim-current-name');
  
  statusBar.style.display = 'block';
  nameEl.textContent = teamName;
  
  showToast(`🔌 模擬器已載入 [${teamName}] 的邏輯！`, '⚙️');
  resetHardwareToDefault();
}

function resetHardwareToDefault() {
  const redBox = document.getElementById('red-light-box');
  const greenBox = document.getElementById('green-light-box');
  
  redBox.classList.add('active-red');
  greenBox.classList.remove('active-green', 'walking');
  stopBeeping();
}

function getActionsForTrigger(triggerValue) {
  const actions = [];
  const combinedBlocks = [
    ...appState.activeSimulationData.task1,
    ...appState.activeSimulationData.task2
  ];
  
  let currentTrigger = null;
  for (let block of combinedBlocks) {
    if (block.type === 'trigger') {
      currentTrigger = block.value;
    } else if (block.type === 'action') {
      if (currentTrigger === triggerValue) {
        actions.push(block.value);
      }
    }
  }
  return actions;
}

function runHardwareSimulation(event) {
  const activeActions = getActionsForTrigger(event);
  
  if (activeActions.length === 0) {
    if (event === 'release') {
      resetHardwareToDefault();
    }
    return;
  }
  
  const redBox = document.getElementById('red-light-box');
  const greenBox = document.getElementById('green-light-box');
  
  activeActions.forEach(action => {
    switch (action) {
      case 'walk':
        greenBox.classList.add('active-green', 'walking');
        redBox.classList.remove('active-red');
        break;
      case 'stop':
        greenBox.classList.remove('active-green', 'walking');
        break;
      case 'red':
        redBox.classList.add('active-red');
        greenBox.classList.remove('active-green', 'walking');
        break;
      case 'beep':
        startBeeping();
        break;
      case 'mute':
        stopBeeping();
        break;
    }
  });
}

// ==========================================
// 👨‍🏫 教師展示看板控制 (30人座號版)
// ==========================================
function updateTeacherDashboard() {
  const grid = document.getElementById('submission-grid');
  grid.innerHTML = '';
  
  let totalStudents = 30;
  let submittedCount = 0;
  let task1SuccessCount = 0;
  let task2SuccessCount = 0;
  
  for (let i = 1; i <= totalStudents; i++) {
    const studentData = appState.submissions[i];
    const hasData = studentData.task1.length > 0 || studentData.task2.length > 0;
    
    if (hasData) submittedCount++;
    
    const isTask1Ok = checkLogicCorrectness(studentData.task1, 'press', 'walk');
    const isTask2Ok = checkLogicCorrectness(studentData.task2, 'release', ['stop', 'beep']);
    
    if (isTask1Ok) task1SuccessCount++;
    if (isTask2Ok) task2SuccessCount++;
    
    const card = document.createElement('div');
    card.className = `submitted-note ${appState.activeSimulationName === studentData.name ? 'selected' : ''}`;
    
    const renderMiniBlocks = (blocks) => {
      if (blocks.length === 0) return `<span style="color:var(--text-muted); font-size:0.75rem;">無內容</span>`;
      return blocks.map(b => {
        let color = '#ff9100';
        if (b.type === 'action') color = '#2979ff';
        if (b.type === 'reason') color = '#00e5ff';
        return `<span class="mini-block" style="background:${color}">${b.label.split(' ')[0]}</span>`;
      }).join('');
    };

    const isComplete = isTask1Ok && isTask2Ok;
    
    card.innerHTML = `
      <div class="note-header">
        <span>👥 ${studentData.name}</span>
        <span class="note-status-dot ${isComplete ? 'complete' : ''}" title="${isComplete ? '邏輯正確' : '邏輯待優化'}"></span>
      </div>
      <div class="note-content-preview">
        <div class="preview-task">
          <span>任務一 (按下)：</span>
          <div class="preview-blocks">
            ${renderMiniBlocks(studentData.task1)}
          </div>
        </div>
        <div class="preview-task" style="margin-top:0.35rem;">
          <span>任務二 (放開)：</span>
          <div class="preview-blocks">
            ${renderMiniBlocks(studentData.task2)}
          </div>
        </div>
      </div>
      <div class="note-action">⚡ 點擊載入模擬器</div>
    `;
    
    card.addEventListener('click', () => {
      document.querySelectorAll('.submitted-note').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      loadSimulationFromObject(studentData.name, studentData.task1, studentData.task2);
    });
    
    grid.appendChild(card);
  }
  
  document.getElementById('stat-sub-count').textContent = `${submittedCount} / ${totalStudents}`;
  
  const task1Rate = submittedCount > 0 ? Math.round((task1SuccessCount / submittedCount) * 100) : 0;
  const task2Rate = submittedCount > 0 ? Math.round((task2SuccessCount / submittedCount) * 100) : 0;
  
  document.getElementById('stat-task1-ok').textContent = `${task1Rate}%`;
  document.getElementById('stat-task2-ok').textContent = `${task2Rate}%`;
}

function checkLogicCorrectness(blocks, requiredTrigger, requiredActions) {
  if (!blocks || blocks.length === 0) return false;
  
  const hasTrigger = blocks.some(b => b.type === 'trigger' && b.value === requiredTrigger);
  if (!hasTrigger) return false;
  
  let isTargetTriggerZone = false;
  const activeActions = [];
  
  for (let b of blocks) {
    if (b.type === 'trigger') {
      isTargetTriggerZone = (b.value === requiredTrigger);
    } else if (b.type === 'action' && isTargetTriggerZone) {
      activeActions.push(b.value);
    }
  }
  
  if (Array.isArray(requiredActions)) {
    return requiredActions.every(act => activeActions.includes(act));
  } else {
    return activeActions.includes(requiredActions);
  }
}

function loadPresetSubmissions() {
  Object.keys(presetSubmissions).forEach(key => {
    appState.submissions[key] = {
      name: presetSubmissions[key].name,
      task1: [...presetSubmissions[key].task1],
      task2: [...presetSubmissions[key].task2]
    };
  });
  saveSubmissionsToStorage();
  updateTeacherDashboard();
  showToast('📥 已成功載入 5 組示範座號數據！', '✨');
}

function clearAllSubmissions() {
  if (confirm(`⚠️ 確定要清空 ${appState.currentClass} 班全體已提交的思考流程嗎？這將無法復原。`)) {
    const storageKey = `traffic_light_submissions_${appState.currentClass}`;
    localStorage.removeItem(storageKey);
    initSubmissions();
    updateTeacherDashboard();
    
    loadActiveSimulationToCurrentTeam();
    resetHardwareToDefault();
    updateNKNUBlockCode();
    
    showToast(`🧹 ${appState.currentClass} 班提交數據已全部清空`, '🗑️');
  }
}

// ==========================================
// ⚙️ 事件監聽與資料連動
// ==========================================
function setupEventListeners() {
  
  // --- 班級選擇連動 ---
  const classSelector = document.getElementById('class-selector');
  classSelector.addEventListener('change', (e) => {
    appState.currentClass = e.target.value;
    
    // 重新載入儲存檔與 UI
    initSubmissions();
    renderTeamGrid();
    
    // 重設選中座號為 1 號
    appState.selectedTeam = 1;
    renderWhiteboard();
    loadActiveSimulationToCurrentTeam();
    resetHardwareToDefault();
    updateNKNUBlockCode();
    
    // 若在教師端則刷新看板
    if (appState.currentMode === 'teacher') {
      updateTeacherDashboard();
    }
    
    showToast(`🏫 已載入 ${appState.currentClass} 班的資料庫`, '🏫');
  });

  // --- NKNU Block 面板折疊控制 ---
  const showNknuBtn = document.getElementById('btn-show-nknu');
  const hideNknuBtn = document.getElementById('btn-hide-nknu');
  const nknuPanel = document.getElementById('nknu-block-panel');
  
  showNknuBtn.addEventListener('click', () => {
    nknuPanel.style.display = 'block';
    showNknuBtn.style.display = 'none';
    updateNKNUBlockCode();
  });
  
  hideNknuBtn.addEventListener('click', () => {
    nknuPanel.style.display = 'none';
    showNknuBtn.style.display = 'inline-flex';
  });

  // --- 頂部模式切換 ---
  const btnStudent = document.getElementById('btn-mode-student');
  const btnTeacher = document.getElementById('btn-mode-teacher');
  const viewStudent = document.getElementById('view-student');
  const viewTeacher = document.getElementById('view-teacher');
  const simStatusBar = document.getElementById('sim-status-bar');
  
  btnStudent.addEventListener('click', () => {
    appState.currentMode = 'student';
    btnStudent.classList.add('active');
    btnTeacher.classList.remove('active');
    viewStudent.style.display = 'flex';
    viewTeacher.style.display = 'none';
    
    simStatusBar.style.display = 'none';
    loadActiveSimulationToCurrentTeam();
    resetHardwareToDefault();
  });
  
  btnTeacher.addEventListener('click', () => {
    appState.currentMode = 'teacher';
    btnTeacher.classList.add('active');
    btnStudent.classList.remove('active');
    viewStudent.style.display = 'none';
    viewTeacher.style.display = 'flex';
    
    updateTeacherDashboard();
  });
  
  // --- 學生端任務標籤切換 ---
  const tabTask1 = document.getElementById('tab-task1');
  const tabTask2 = document.getElementById('tab-task2');
  
  tabTask1.addEventListener('click', () => {
    appState.currentTask = 'task1';
    tabTask1.classList.add('active');
    tabTask2.classList.remove('active');
    updateTaskView();
  });
  
  tabTask2.addEventListener('click', () => {
    appState.currentTask = 'task2';
    tabTask2.classList.add('active');
    tabTask1.classList.remove('active');
    updateTaskView();
  });
  
  // --- 積木工具箱點擊 ---
  document.querySelectorAll('.toolbox-section .logic-block').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-type');
      const value = btn.getAttribute('data-value');
      const label = btn.textContent.trim();
      addBlock(type, value, label);
    });
  });
  
  // --- 白板按鈕控制 ---
  document.getElementById('btn-clear-board').addEventListener('click', clearWhiteboard);
  document.getElementById('btn-submit-board').addEventListener('click', submitWhiteboard);
  
  // --- 教師端按鈕控制 ---
  document.getElementById('btn-load-presets').addEventListener('click', loadPresetSubmissions);
  document.getElementById('btn-clear-submissions').addEventListener('click', clearAllSubmissions);
  
  // --- 模擬器實體按鈕互動 ---
  const simButton = document.getElementById('virtual-button');
  
  const handleButtonPress = (e) => {
    if (e) e.preventDefault();
    if (appState.isButtonPressed) return;
    
    appState.isButtonPressed = true;
    simButton.classList.add('pressed');
    
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    runHardwareSimulation('press');
  };
  
  const handleButtonRelease = (e) => {
    if (e) e.preventDefault();
    if (!appState.isButtonPressed) return;
    
    appState.isButtonPressed = false;
    simButton.classList.remove('pressed');
    
    runHardwareSimulation('release');
  };
  
  simButton.addEventListener('mousedown', handleButtonPress);
  window.addEventListener('mouseup', handleButtonRelease);
  
  simButton.addEventListener('touchstart', handleButtonPress);
  window.addEventListener('touchend', handleButtonRelease);
}

// ==========================================
// 💬 全域 Toast 訊息浮窗
// ==========================================
let toastTimeout = null;

function showToast(message, icon = '✨') {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-message');
  const iconEl = document.getElementById('toast-icon');
  
  iconEl.textContent = icon;
  msgEl.textContent = message;
  
  toast.classList.add('show');
  
  if (toastTimeout) {
    clearTimeout(toastTimeout);
  }
  
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}
