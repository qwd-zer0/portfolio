"use strict";

// 체험 도구는 GitHub 요청과 독립적으로 표시한다.
const toolGrid = document.querySelector("#tools");
const tools = [
    {
        name: "집중 타이머",
        type: "timer",
        description: "분과 초를 정해 집중하고, 필요하면 잠시 멈췄다가 이어 갈 수 있어요.",
    },
    {
        name: "하루 가계부",
        type: "money",
        description: "지출 제목과 금액을 기록하고 날짜별로 내역과 합계를 확인해요.",
    },
    {
        name: "오늘의 할 일",
        type: "tasks",
        description: "할 일을 적고, 끝낸 항목을 체크하면 완료한 개수를 볼 수 있습니다.",
    },
];

// 카드 표지에 쓸 아이콘
const drawings = {
    timer: '<circle cx="16" cy="18" r="11"/><path d="M12 2h8M16 2v5M24 10l3-3M16 11v7l5 2"/>',
    money: '<path d="M27 11V9H6q-3 0-3 3v13q0 3 3 3h21V11M4 10l19-7v6"/><rect x="19" y="14" width="10" height="8" rx="2"/><circle cx="23" cy="18" r=".8"/>',
    tasks: '<rect x="6" y="5" width="21" height="24" rx="3"/><rect x="12" y="2" width="9" height="6" rx="2" fill="var(--panel)"/><path d="m10 14 2 2 4-5m2 3h5m-13 7 2 2 4-5m2 3h5"/>',
};

function makeTool({ name, type, description }) {
    const article = document.createElement("article");
    article.classList.add("card");
    article.innerHTML = `
        <div class="cover" aria-hidden="true">
            <svg viewBox="0 0 32 32">${drawings[type]}</svg>
        </div>
        <h3>${name}</h3>
        <p>${description}</p>
        <button class="launch" type="button" data-demo="${type}"
                aria-label="${name} 직접 해보기" aria-haspopup="dialog">
            직접 해보기
        </button>
    `;
    return article;
}
toolGrid.replaceChildren(...tools.map(makeTool));

// STEP 29. 프로젝트 카드의 버튼을 누르면 공통 대화상자를 연다.
// 세 도구의 기록은 현재 페이지에만 남고 새로고침하면 사라진다.
const dialog = document.querySelector("#demo");
const player = document.querySelector("#player");
const expenses = [];
const todoList = [];

toolGrid.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-demo]");
    if (!button) return;

    const type = button.dataset.demo;
    const title = button.closest("article").querySelector("h3").textContent;
    document.querySelector("#demo-title").textContent = title;

    if (type === "timer") {
        showTimer();
    } else {
        if (type === "money") showLedger();
        else showTasks();
    }
    dialog.showModal();
});

document.querySelector("#close").addEventListener("click", () => dialog.close());

// STEP 30. 타이머는 종료 시각을 기준으로 남은 시간을 계산한다.
let duration = 25 * 60 * 1000;
let remaining = duration;
let endTime = 0;
let ticker;

dialog.addEventListener("close", () => {
    clearInterval(ticker);
});

function showTimer() {
    player.innerHTML = `
        <output class="clock" aria-live="off"></output>
        <div class="setup">
            <div><label for="minutes">분</label><input type="number" inputmode="numeric" min="0" max="999" required id="minutes"></div>
            <div><label for="seconds">초</label><input type="number" inputmode="numeric" min="0" max="59" required id="seconds"></div>
        </div>
        <div class="actions">
            <button type="button" class="button primary" id="play"></button>
            <button type="button" class="button" id="reset">초기화</button>
        </div>
        <p role="status"></p>
    `;
    const clock = player.querySelector("output");
    const play = player.querySelector("#play");
    const notice = player.querySelector("p");
    const twoDigits = (n) => String(n).padStart(2, "0");

    const minutes = player.querySelector("#minutes");
    const secondsInput = player.querySelector("#seconds");
    function showDuration() {
        minutes.value = Math.floor(duration / 60000);
        secondsInput.value = (duration / 1000) % 60;
        play.disabled = false;
    }
    showDuration();
    player.querySelector(".setup").addEventListener("input", () => {
        const ms = (minutes.valueAsNumber * 60 + secondsInput.valueAsNumber) * 1000;
        if (!minutes.validity.valid || !secondsInput.validity.valid || !(ms > 0)) {
            play.disabled = true;
            clock.textContent = "--:--";
            notice.textContent = "분은 0~999, 초는 0~59 사이의 정수로 총 1초 이상 설정해 주세요.";
            return;
        }
        duration = remaining = ms;
        renderTimer();
    });

    function renderTimer() {
        if (endTime) {
            remaining = Math.max(0, endTime - Date.now());
            if (remaining === 0) {
                endTime = 0;
                clearInterval(ticker);
            }
        }

        minutes.disabled = secondsInput.disabled = Boolean(endTime);
        play.disabled = false;
        const seconds = Math.ceil(remaining / 1000);
        clock.textContent = twoDigits(Math.floor(seconds / 60)) + ":" + twoDigits(seconds % 60);
        let label = "시작";
        if (endTime) label = "일시정지";
        else if (!remaining) label = "다시 시작";
        else if (remaining < duration) label = "계속하기";
        if (play.textContent !== label) play.textContent = label;

        const message =
            remaining === 0
                ? "집중 시간이 끝났어요. 잠시 쉬어 가세요."
                : "창을 닫아도 타이머는 계속됩니다. 새로고침하면 초기화됩니다.";
        if (notice.textContent !== message) notice.textContent = message;
    }

    play.addEventListener("click", () => {
        clearInterval(ticker);
        if (endTime) {
            remaining = Math.max(0, endTime - Date.now());
            endTime = 0;
        } else {
            if (remaining === 0) remaining = duration;
            endTime = Date.now() + remaining;
            ticker = setInterval(renderTimer, 250);
        }
        renderTimer();
    });

    player.querySelector("#reset").addEventListener("click", () => {
        clearInterval(ticker);
        endTime = 0;
        remaining = duration;
        showDuration();
        renderTimer();
    });

    renderTimer();
    if (endTime) ticker = setInterval(renderTimer, 250);
}

// 날짜는 UTC가 아닌 기기의 현지 날짜를 사용한다.
function showLedger() {
    player.innerHTML = `
        <div class="day-total"></div>
        <output aria-label="선택한 날짜 지출 합계"></output>
        <form class="ledger">
            <div class="full"><label for="expense-title">지출 제목</label>
                <input id="expense-title" maxlength="50" required placeholder="예) 점심 식사"></div>
            <div><label for="amount">금액(원)</label>
                <input id="amount" type="number" inputmode="numeric" min="1" max="999999999" step="1" required placeholder="예) 8000"></div>
            <div><label for="expense-date">날짜</label>
                <input type="date" id="expense-date" required></div>
            <button type="submit" class="button primary">지출 추가</button>
        </form>
        <ul aria-label="지출 내역"></ul>
        <p class="hint">날짜를 바꾸면 그날의 내역이 보여요. 새로고침하면 기록이 지워져요.</p>
    `;
    const title = player.querySelector("#expense-title");
    const amount = player.querySelector("#amount");
    const date = player.querySelector("#expense-date");
    const list = player.querySelector("ul");
    const won = value => value.toLocaleString("ko-KR") + "원";
    const now = new Date();
    date.value = [now.getFullYear(), now.getMonth()+1, now.getDate()]
        .map(n => String(n).padStart(2, "0")).join("-");

    function renderDay() {
        const items = expenses.filter(item => item.date === date.value);
        player.querySelector(".day-total").textContent = date.value
            ? `${date.value} · 지출 ${items.length}건` : "날짜를 선택해 주세요.";
        player.querySelector("output").textContent = won(items.reduce((sum, item) => sum + item.amount, 0));
        list.replaceChildren();
        items.forEach(item => {
            const row = document.createElement("li");
            row.className = "expense";
            const name = document.createElement("span");
            name.textContent = item.title;
            const value = document.createElement("strong");
            value.textContent = won(item.amount);
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "삭제";
            button.setAttribute("aria-label", item.title + " 삭제");
            button.addEventListener("click", () => {
                expenses.splice(expenses.indexOf(item), 1);
                renderDay();
                title.focus();
            });
            row.append(name, value, button);
            list.append(row);
        });
    }
    date.addEventListener("input", renderDay);
    title.addEventListener("input", () => title.setCustomValidity(""));
    player.querySelector("form").addEventListener("submit", event => {
        event.preventDefault();
        if (!title.value.trim()) {
            title.setCustomValidity("지출 제목을 입력해 주세요.");
            title.reportValidity();
            return;
        }
        expenses.unshift({ title: title.value.trim(), amount: amount.valueAsNumber, date: date.value });
        title.value = amount.value = "";
        renderDay();
        title.focus();
    });
    renderDay();
}

function showTasks() {
    const data = todoList;
    const label = "할 일";
    player.innerHTML = `
        <output></output>
        <form>
            <label for="demo-input" class="sr-only">${label}</label><input id="demo-input" required placeholder="${label}">
            <button type="submit" class="button primary">추가</button>
        </form>
        <ul></ul>
        <p>새로고침하면 연습 기록이 지워집니다.</p>
    `;

    const input = player.querySelector("input");
    const list = player.querySelector("ul");
    const total = player.querySelector("output");
    input.maxLength = 60;
    input.pattern = ".*\\S.*";
    input.title = "공백 외에 한 글자 이상 입력해 주세요.";

    function updateTotal() {
        const doneCount = data.filter((item) => item.done).length;
        total.textContent = `${doneCount} / ${data.length} 완료`;
    }

    function drawList() {
        list.replaceChildren();
        data.forEach((item, index) => {
            const row = document.createElement("li");
            const task = document.createElement("label");
            const box = document.createElement("input");
            box.type = "checkbox";
            box.checked = item.done;
            box.addEventListener("change", () => {
                item.done = box.checked;
                updateTotal();
            });

            // 사용자가 입력한 할 일은 HTML로 해석하지 않고 글자로 표시한다.
            const text = document.createElement("span");
            text.textContent = item.value;
            task.append(box, text);
            row.append(task);

            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "삭제";
            remove.setAttribute("aria-label", item.value + " 삭제");
            remove.addEventListener("click", () => {
                data.splice(index, 1);
                drawList();
                input.focus();
            });
            row.append(remove);
            list.append(row);
        });
        updateTotal();
    }

    player.querySelector("form").addEventListener("submit", (event) => {
        event.preventDefault();
        if (!input.value.trim() || !input.checkValidity()) return;
        const value = input.value.trim();
        data.unshift({ value, done: false });
        input.value = "";
        drawList();
        input.focus();
    });
    drawList();
}

