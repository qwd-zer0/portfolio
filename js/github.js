"use strict";

// STEP 26. GitHub 공개 저장소 카드
// 따옴표 안에 공개 GitHub 아이디만 입력한다. 비워 두면 외부 요청을 생략한다.
const githubUser = "qwd-zer0";
const cards = document.querySelector("#cards");
const statusText = document.querySelector("#status");
const retryButton = document.querySelector("#retry");
const social = document.querySelector("#social");

// 저장소 정보 한 건을 article 요소 한 개로 변환한다.
function makeCard({ name, language, description, html_url }) {
    const article = document.createElement("article");
    article.classList.add("card");
    // 고정된 뼈대만 HTML로 만들고 외부 데이터는 텍스트로 넣는다.
    article.innerHTML = `
    <span class="language"></span>
    <h3></h3>
    <p></p>
  `;
    article.querySelector("span").textContent = language || "기타";
    article.querySelector("p").textContent = description ||
        (name === "portfolio" ? "지금 보고 계신 포트폴리오의 HTML, CSS, JavaScript 코드입니다." : "등록된 설명이 없습니다.");
    const title = article.querySelector("h3");
    if (typeof html_url === "string" && html_url.startsWith("https://github.com/")) {
        const link = document.createElement("a");
        link.href = html_url;
        link.textContent = name;
        title.append(link);
    } else {
        title.textContent = name;
    }
    return article;
}

// STEP 27. 상태에 맞춰 목록과 안내 문구를 함께 바꾼다.
function renderProjects(state, repos = [], detail = "") {
    const messages = {
        loading: "프로젝트를 불러오는 중입니다…",
        success: `공개 저장소 ${repos.length}개 · 최근 업데이트 순`,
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
        renderProjects("empty");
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
