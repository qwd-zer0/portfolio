"use strict";

const cards = document.querySelector("#cards");
const statusText = document.querySelector("#status");
const retry = document.querySelector("#retry");
const filters = document.querySelector("#filters");
// STATE 객체는 개별 변수로 흩어질 요청 상태와 필터 값을 한곳에 모아 추적하기 쉽게 한다.
// 이벤트 처리기는 상태를 바꾸고, renderProjects는 그 상태를 읽어 화면을 갱신한다.
const projectState = { phase: "loading", repos: [], language: "전체", error: "" };

// 외부 데이터는 HTML로 해석되지 않도록 텍스트와 속성으로 넣는다.
function makeRepo({ name, description, language, stargazers_count, updated_at }) {
    const article = document.createElement("article");
    article.classList.add("card", "repo");
    const title = document.createElement("h3");
    const link = document.createElement("a");
    link.href = `https://github.com/${GITHUB_USER}/${encodeURIComponent(name)}`;
    link.textContent = name;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    title.append(link);
    const intro = document.createElement("p");
    intro.textContent = description || (name === "portfolio"
        ? "지금 보고 계신 준영의 노트 소스 코드예요." : "GitHub에서 코드를 살펴보세요.");
    const meta = document.createElement("div");
    meta.classList.add("meta");
    const updated = new Date(updated_at).toLocaleDateString("ko-KR");
    [language, `★ ${stargazers_count}`, `${updated} 수정`].forEach(value => {
        const span = document.createElement("span");
        span.textContent = value;
        meta.append(span);
    });
    article.append(title, intro, meta);
    return article;
}

function renderProjects() {
    const { phase, repos, language, error } = projectState;
    cards.replaceChildren();
    retry.hidden = phase !== "error";
    cards.setAttribute("aria-busy", String(phase === "loading"));
    if (phase === "loading") {
        statusText.textContent = "프로젝트 로딩 중…";
        return;
    }
    if (phase === "error") {
        statusText.textContent = "프로젝트를 불러올 수 없습니다. " + error;
        return;
    }
    const visible = repos.filter(repo => language === "전체" || repo.language === language);
    statusText.textContent = visible.length ? "" : "표시할 프로젝트가 없습니다.";
    cards.replaceChildren(...visible.map(makeRepo));
    filters.querySelectorAll("button").forEach(button => {
        button.setAttribute("aria-pressed", String(button.textContent === language));
    });
}

function renderFilters() {
    filters.replaceChildren();
    if (!projectState.repos.length) return;
    const languages = new Set(projectState.repos.map(repo => repo.language));
    ["전체", ...languages].forEach(language => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = language;
        button.addEventListener("click", () => {
            projectState.language = language;
            renderProjects();
        });
        filters.append(button);
    });
}

async function loadProjects() {
    projectState.phase = "loading";
    projectState.language = "전체";
    projectState.repos = [];
    renderFilters();
    renderProjects();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
        const url = `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`;
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
            if ([403, 429].includes(response.status)) throw new Error("limit");
            throw new Error("request");
        }
        const data = await response.json();
        projectState.repos = data.map(repo => ({ ...repo, language: repo.language || "기타" }));
        projectState.phase = data.length ? "success" : "empty";
    } catch (error) {
        projectState.phase = "error";
        projectState.error = error.message === "limit"
            ? "GitHub 요청이 제한됐어요. 잠시 후 다시 시도해 주세요."
            : "연결을 확인하고 다시 시도해 주세요.";
    } finally {
        clearTimeout(timeout);
        renderFilters();
        renderProjects();
    }
}

retry.addEventListener("click", loadProjects);
loadProjects();
