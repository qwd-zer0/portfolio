"use strict";

const menu = document.querySelector("#menu");
const links = document.querySelector("#links");
const header = document.querySelector("header");
const themeButton = document.querySelector("#theme");
const toTop = document.querySelector("#top");
const mobile = window.matchMedia("(max-width: 768px)");
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const navLinks = [...links.querySelectorAll("a")];
const sections = navLinks.map(link => document.querySelector(link.hash));

// 처음에는 기기 설정을 따르고 직접 고른 테마가 있으면 우선한다.
let preference = null;
try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") preference = saved;
} catch { /* 저장소가 차단된 브라우저에서도 테마 전환은 가능하다. */ }

function renderTheme() {
    const dark = preference ? preference === "dark" : systemDark.matches;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.title = dark ? "라이트 모드로 전환" : "다크 모드로 전환";
}

themeButton.addEventListener("click", () => {
    preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", preference); } catch { /* 현재 탭에서만 유지 */ }
    renderTheme();
});
systemDark.addEventListener("change", renderTheme);
renderTheme();

// 메뉴 상태와 스크린 리더의 안내를 함께 갱신한다.
function setMenu(open) {
    menu.classList.toggle("active", open);
    links.classList.toggle("active", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
}
menu.addEventListener("click", () => setMenu(!links.classList.contains("active")));
mobile.addEventListener("change", () => setMenu(false));
document.addEventListener("click", event => {
    if (!header.contains(event.target) || event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && links.classList.contains("active")) {
        setMenu(false);
        menu.focus();
    }
});
header.addEventListener("focusout", event => {
    if (!header.contains(event.relatedTarget)) setMenu(false);
});

function updateScroll() {
    header.classList.toggle("scrolled", window.scrollY >= 60);
    toTop.hidden = window.scrollY < 300;
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let current = 0;
    sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= header.offsetHeight + 36) current = i;
    });
    if (bottom) current = sections.length - 1;
    navLinks.forEach((link, i) => {
        if (current === i) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
    });
}
window.addEventListener("scroll", updateScroll, { passive: true });
window.addEventListener("resize", updateScroll);
window.addEventListener("load", updateScroll);
updateScroll();

if (!reduced.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.intersectionRatio >= 0.2) {
                entry.target.classList.add("entered");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });
    document.querySelectorAll(".reveal").forEach(el => observer.observe(el));
}

// 문장 전체를 보조 기술에 한 번만 읽히고 화면에서는 한 글자씩 표시한다.
const greeting = document.querySelector("#typing");
if (!reduced.matches) {
    const text = greeting.textContent;
    greeting.closest("h1").setAttribute("aria-label", greeting.closest("h1").textContent);
    greeting.classList.add("typing");
    let count = 1;
    greeting.textContent = text.slice(0, count);
    const interval = setInterval(() => {
        count++;
        greeting.textContent = text.slice(0, count);
        if (count >= text.length) {
            clearInterval(interval);
            greeting.classList.remove("typing");
        }
    }, 110);
}
