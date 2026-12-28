"use strict";

// STEP 21. html의 data-theme가 바뀌면 CSS 변수가 함께 바뀐다.
const root = document.documentElement;
const themeButton = document.querySelector("#theme");
const themeKey = "portfolio-theme";

function applyTheme(theme) {
    root.dataset.theme = theme;
    const dark = theme === "dark";
    themeButton.textContent = dark ? "☀️" : "🌙";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.title = dark ? "라이트 모드로 전환" : "다크 모드로 전환";
}

// 저장이 차단된 브라우저에서도 현재 페이지의 테마 전환은 가능하다.
let initialTheme = "light";
try {
    if (localStorage.getItem(themeKey) === "dark") initialTheme = "dark";
} catch {
    // 처음에는 밝은 테마를 사용한다.
}
applyTheme(initialTheme);

themeButton.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
        localStorage.setItem(themeKey, next);
    } catch {
        // 현재 페이지에만 적용한다.
    }
});

// STEP 22. 모바일 메뉴의 모양과 접근성 정보를 함께 변경한다.
const menuButton = document.querySelector("#menu");
const links = document.querySelector("#links");
const navLinks = links.querySelectorAll("a");
const desktop = window.matchMedia("(min-width: 768px)");

function showMenu(open) {
    links.classList.toggle("active", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    menuButton.textContent = open ? "×" : "☰";
}

menuButton.addEventListener("click", (event) => {
    const open = !links.classList.contains("active");
    showMenu(open);
    // 키보드로 메뉴를 열면 첫 링크부터 탐색할 수 있게 한다.
    if (open && event.detail === 0) navLinks[0].focus();
});

document.addEventListener("click", (event) => {
    if (!menuButton.contains(event.target) && links.classList.contains("active")) {
        showMenu(false);
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && links.classList.contains("active")) {
        showMenu(false);
        menuButton.focus();
    }
});
desktop.addEventListener("change", () => showMenu(false));

// STEP 23. 부드러운 이동은 CSS의 scroll-behavior와 HTML의 href가 담당한다.
const header = document.querySelector(".header");
const topLink = document.querySelector("#top");
const sections = document.querySelectorAll("main section[id]");

function updateNavigation() {
    header.classList.toggle("scrolled", window.scrollY >= 60);
    topLink.hidden = window.scrollY < 300;

    // 상단 메뉴 바로 아래를 지난 가장 최근 섹션이 현재 위치다.
    const boundary = header.getBoundingClientRect().bottom + 12;
    let current = "home";
    sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= boundary) current = section.id;
    });
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
        current = "contact";
    }

    navLinks.forEach((link) => {
        if (link.hash === "#" + current) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

window.addEventListener("scroll", updateNavigation, { passive: true });
window.addEventListener("resize", updateNavigation);
window.addEventListener("load", updateNavigation);
updateNavigation();

// STEP 24. 요소가 20% 이상 보일 때 한 번만 등장시킨다.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.intersectionRatio >= 0.2) {
                    entry.target.classList.remove("waiting");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.2 },
    );

    document.querySelectorAll(".reveal").forEach((element) => {
        // 화면보다 지나치게 큰 요소가 영원히 숨겨지는 것을 방지한다.
        if (element.getBoundingClientRect().height <= window.innerHeight * 4) {
            element.classList.add("waiting");
            observer.observe(element);
        }
    });
}
