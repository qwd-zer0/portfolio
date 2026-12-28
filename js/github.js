"use strict";

// STEP 26. 예시 프로젝트와 GitHub 저장소 카드
// 따옴표 안에 공개 GitHub 아이디만 입력한다. 비워 두면 예시 도구 3개가 나온다.
const githubUser = "qwd-zer0";
const cards = document.querySelector("#cards");
const statusText = document.querySelector("#status");
const retryButton = document.querySelector("#retry");
const social = document.querySelector("#social");

const samples = [
    {
        name: "집중 타이머",
        type: "timer",
        description: "휴대폰을 꺼내지 않고 25분 동안 한 가지 일에 집중해 보세요.",
    },
    {
        name: "하루 가계부",
        type: "money",
        description: "금액을 한 건씩 더하면서 오늘 쓴 돈을 바로 확인해 보세요.",
    },
    {
        name: "오늘의 할 일",
        type: "tasks",
        description: "할 일을 추가하고 체크할 때마다 완료한 개수가 바뀝니다.",
    },
];

// 카드 표지에 쓸 아이콘
const drawings = {
    timer: '<circle cx="16" cy="18" r="11"/><path d="M12 2h8M16 2v5M24 10l3-3M16 11v7l5 2"/>',
    money: '<path d="M27 11V9H6q-3 0-3 3v13q0 3 3 3h21V11M4 10l19-7v6"/><rect x="19" y="14" width="10" height="8" rx="2"/><circle cx="23" cy="18" r=".8"/>',
    tasks: '<rect x="6" y="5" width="21" height="24" rx="3"/><rect x="12" y="2" width="9" height="6" rx="2" fill="#f1e4ff"/><path d="m10 14 2 2 4-5m2 3h5m-13 7 2 2 4-5m2 3h5"/>',
};

// 저장소 정보 한 건을 article 요소 한 개로 변환한다.
function makeCard({ name, language, description, html_url, type }) {
    const article = document.createElement("article");
    article.classList.add("card");
    // 고정된 뼈대만 HTML로 만들고 외부 데이터는 텍스트로 넣는다.
    article.innerHTML = `
    <span></span>
    <h3></h3>
    <p></p>
  `;
    article.querySelector("span").textContent = language || "기타";
    article.querySelector("p").textContent = description || "등록된 설명이 없습니다.";
    const title = article.querySelector("h3");
    if (typeof html_url === "string" && html_url.startsWith("https://github.com/")) {
        const link = document.createElement("a");
        link.href = html_url;
        link.textContent = name;
        title.append(link);
    } else {
        title.textContent = name;
    }
    if (Object.hasOwn(drawings, type)) {
        const cover = article.querySelector("span");
        cover.classList.add("cover", type);
        cover.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${drawings[type]}</svg>`;
        const launch = document.createElement("button");
        launch.type = "button";
        launch.className = "button";
        launch.textContent = "직접 해보기";
        launch.setAttribute("aria-label", name + " 직접 해보기");
        launch.dataset.demo = type;
        launch.setAttribute("aria-haspopup", "dialog");
        article.append(launch);
    }
    return article;
}

// STEP 27. 상태에 맞춰 목록과 안내 문구를 함께 바꾼다.
function renderProjects(state, repos = [], detail = "") {
    const messages = {
        sample: "공부와 생활비 관리를 위한 세 가지 도구를 직접 사용해 보세요.",
        loading: "프로젝트를 불러오는 중입니다…",
        success: `최근 업데이트 순으로 공개 저장소 ${repos.length}개를 표시합니다.`,
        empty: "표시할 프로젝트가 없습니다.",
        error: "프로젝트를 불러올 수 없습니다. " + detail,
    };
    cards.setAttribute("aria-busy", String(state === "loading"));
    statusText.textContent = messages[state];
    retryButton.hidden = state !== "error";
    cards.replaceChildren(...repos.map(makeCard));
}

// STEP 28. 계정을 설정했을 때만 실제 공개 저장소를 요청한다.
async function loadProjects() {
    const user = githubUser.trim();
    if (!user) {
        renderProjects("sample", samples);
        return;
    }

    social.hidden = false;
    social.href = `https://github.com/${encodeURIComponent(user)}`;
    renderProjects("loading");
    try {
        const url = `https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=updated&per_page=30`;
        const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (response.status === 403 || response.status === 429) {
            renderProjects(
                "error",
                [],
                "접근 제한 또는 요청 횟수 제한이 있습니다. 잠시 후 다시 시도해 주세요.",
            );
            return;
        }
        if (response.status === 404) {
            renderProjects("error", [], "GitHub 아이디가 맞는지 확인해 주세요.");
            return;
        }
        if (!response.ok) throw new Error("HTTP 요청 실패");
        const repos = await response.json();
        if (!Array.isArray(repos)) throw new Error("잘못된 응답 형식");
        renderProjects(repos.length ? "success" : "empty", repos);
    } catch {
        renderProjects("error", [], "인터넷 연결을 확인한 뒤 다시 시도해 주세요.");
    }
}

retryButton.addEventListener("click", loadProjects);
loadProjects();
