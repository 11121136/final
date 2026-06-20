console.log('系統初始化完成，等待指揮官指令...');

if (Notification.permission !== "granted" && Notification.permission !== "denied") {
    Notification.requestPermission();
}

let visitorname = prompt('系統啟動。請輸入您的指揮官代號：');
if (visitorname === '' || visitorname === null){
    visitorname = '訪客';
}
window.alert('歡迎登入，指揮官 ' + visitorname + '。');

const logoElement = document.getElementById('main-logo');
logoElement.innerText = visitorname + "'s Hub";

const titleElement = document.getElementById('hero-title');
titleElement.innerHTML = `我的宇宙，由<span class="highlight">${visitorname}</span>掌控`;

function changeColor(){
    const highlight = document.querySelector('.highlight');
    if (highlight.style.color === 'red'){
        if (document.body.classList.contains('theme-dark')) {
            highlight.style.color = '#38bdf8';
        } else if (document.body.classList.contains('theme-esports')) {
            highlight.style.color = '#22d3ee';
        } else {
            highlight.style.color = '#0284c7';
        }
    } else {
        highlight.style.color = 'red';
    }
}

/* ==========================================================================
   智慧時間語意解析引擎
   ========================================================================== */
function parseDateTimeFromText(text) {
    let targetDate = new Date();
    let hasTime = false;

    if (text.includes("明天")) {
        targetDate.setDate(targetDate.getDate() + 1);
        hasTime = true;
    } else if (text.includes("後天")) {
        targetDate.setDate(targetDate.getDate() + 2);
        hasTime = true;
    } else if (text.includes("今天")) {
        hasTime = true;
    }

    const dateMatch = text.match(/(\d+)\s*[月\/]\s*(\d+)\s*日?/);
    if (dateMatch) {
        let month = parseInt(dateMatch[1]) - 1;
        let day = parseInt(dateMatch[2]);
        targetDate.setMonth(month, day);
        hasTime = true;
    }

    const timeMatch = text.match(/(\d+)[:：](\d+)/) || text.match(/(\d+)\s*[點]\s*(\d*)\s*分?/);
    if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        let minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
        
        if ((text.includes("下午") || text.includes("晚上")) && hours < 12) {
            hours += 12;
        }
        targetDate.setHours(hours, minutes, 0, 0);
        hasTime = true;
    } else {
        if (hasTime) targetDate.setHours(12, 0, 0, 0);
    }

    if (hasTime) {
        let yyyy = targetDate.getFullYear();
        let mm = String(targetDate.getMonth() + 1).padStart(2, '0');
        let dd = String(targetDate.getDate()).padStart(2, '0');
        let hh = String(targetDate.getHours()).padStart(2, '0');
        let min = String(targetDate.getMinutes()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
    }
    return '';
}

/* ==========================================================================
   待辦事項核心邏輯
   ========================================================================== */
let todos = JSON.parse(localStorage.getItem('commanderTodos')) || [];

function saveAndRenderTodos() {
    localStorage.setItem('commanderTodos', JSON.stringify(todos));
    const list = document.getElementById('todo-list');
    const stats = document.getElementById('todo-stats');
    list.innerHTML = '';

    let completedCount = 0;
    todos.forEach((todo, index) => {
        if (todo.completed) completedCount++;

        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''} ${todo.urgent ? 'urgent' : ''}`;
        
        let urgentTagHtml = todo.urgent ? `<span class="urgent-tag">高優先級</span>` : '';
        let timeDisplayHtml = todo.time ? `<span class="todo-time-display">⏱ 排程: ${new Date(todo.time).toLocaleString()}</span>` : '<span class="todo-time-display">待命狀態</span>';

        li.innerHTML = `
            <div class="todo-item-content">
                ${urgentTagHtml}
                <span class="todo-text">${todo.text}</span>
            </div>
            <div>
                ${timeDisplayHtml}
            </div>
        `;

        li.onclick = function() {
            todos[index].completed = !todos[index].completed;
            saveAndRenderTodos();
        };

        li.ondblclick = function(e) {
            e.stopPropagation();
            todos.splice(index, 1);
            saveAndRenderTodos();
        };

        list.appendChild(li);
    });

    stats.innerText = `任務總數 ${todos.length} | 已殲滅 ${completedCount}`;
}

function notifyUser(task, time) {
    if (Notification.permission === "granted") {
        new Notification("指揮中心提醒", { body: `排程時間已達！立即執行任務：${task}` });
    }
}

function scheduleReminder(task, time) {
    const now = new Date();
    const reminderTime = new Date(time);
    const delay = reminderTime - now;
    if (delay > 0) {
        setTimeout(() => notifyUser(task, time), delay);
    }
}

function addTodoItem(text, time = '', isUrgent = false) {
    if (text !== '') {
        todos.push({ text: text, time: time, completed: false, urgent: isUrgent });
        saveAndRenderTodos();
        if (time) scheduleReminder(text, time);
    }
}

function addTodoFromUI() {
    const input = document.getElementById('todo-input');
    const timeInput = document.getElementById('todo-time');
    const text = input.value.trim();
    const time = timeInput.value;

    if (text === '') {
        alert('錯誤：請輸入任務座標與內容！');
        return;
    }

    addTodoItem(text, time, false);
    input.value = '';
    timeInput.value = '';
}

saveAndRenderTodos();

/* ==========================================================================
   系統 AI 與環境控制指令
   ========================================================================== */
const SendBtn = document.getElementById('send-btn');
const userInput = document.getElementById('user-input');
const aiResponse = document.getElementById('ai-response');

const addKeywords = ["新增任務", "提醒我", "幫我記", "我要", "加入排程", "幫我加", "記得要"];
const urgentKeywords = ["緊急", "重要", "立刻", "馬上", "趕快", "急件", "高優先級"];

SendBtn.addEventListener('click', function(){
    const userMessage = userInput.value.trim();

    if (userMessage === ""){
        alert('警告：指令不能為空！');
        return;
    }

    setTimeout(function(){
        let isAddCommand = false;
        let matchedAddKeyword = "";
        
        for (let kw of addKeywords) {
            if (userMessage.includes(kw)) {
                isAddCommand = true;
                matchedAddKeyword = kw;
                break;
            }
        }

        if (isAddCommand) {
            let cleanTask = userMessage.replace(matchedAddKeyword, "").trim();
            
            if (cleanTask !== "") {
                let parsedTime = parseDateTimeFromText(userMessage);

                cleanTask = cleanTask.replace(/(明天|今天|後天)/g, "");
                cleanTask = cleanTask.replace(/\d+\s*[月\/]\s*\d+\s*日?/g, "");
                cleanTask = cleanTask.replace(/\d+\s*[:：]\s*\d+/g, ""); 
                cleanTask = cleanTask.replace(/\d+\s*點\s*\d*\s*分?/g, "");
                cleanTask = cleanTask.replace(/(早上|上午|中午|下午|晚上|凌晨)/g, "");

                let isUrgent = false;
                for (let ukw of urgentKeywords) {
                    if (cleanTask.includes(ukw)) {
                        isUrgent = true;
                        cleanTask = cleanTask.replace(ukw, "");
                    }
                }

                cleanTask = cleanTask.replace(/^[，。、\s]+|[，。、\s]+$/g, "").replace(/\s+/g, " ").trim();

                if(cleanTask !== "") {
                    addTodoItem(cleanTask, parsedTime, isUrgent);
                    let timeReply = parsedTime ? ` (⏱ 系統已鎖定時間: ${new Date(parsedTime).toLocaleString()})` : '';
                    aiResponse.innerText = `系統 AI: 收到。已將任務「${cleanTask}」寫入核心排程。${timeReply}${isUrgent ? ' ⚠️ 標記為高優先級。' : ''}`;
                } else {
                    aiResponse.innerText = "系統 AI: 掃描到時間參數，但缺乏具體的任務代號！";
                }
                
            } else {
                aiResponse.innerText = "系統 AI: 記憶體配置錯誤，請輸入具體任務內容！";
            }
        } 
       
        // 1. 預設模式 (白天/科技灰藍)
        else if (userMessage.includes("淺色") || userMessage.includes("預設") || userMessage.includes("白天")){
            document.body.className = "";
            aiResponse.innerText = "系統 AI: 已切換至「預設操作面板」(淺色科技模式)";
        } 
        // 2. 電競模式：載入 theme-esports
        else if (userMessage.includes("電競") || userMessage.includes("霓虹") || userMessage.includes("紫")){
            document.body.className = "theme-esports";
            aiResponse.innerText = "系統 AI: 效能全開，已啟動「RGB 電競超頻模式」";
        } 
        // 3. 深色模式：載入 theme-dark
        else if (userMessage.includes("深色") || userMessage.includes("晚上")){
            document.body.className = "theme-dark";
            aiResponse.innerText = "系統 AI: 已切換至「夜間潛行模式」";
        } 
        else {
            aiResponse.innerText = "系統 AI: 無法解析指令「" + userMessage + "」，尚未安裝對應模組。";
        }

    }, 300);

    userInput.value = "";
});