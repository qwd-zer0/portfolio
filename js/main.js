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
// onclick은 단일 동작을 지정하기 간단하지만 다시 대입하면 이전 핸들러를 교체한다.
// addEventListener는 여러 리스너를 함께 등록할 수 있다. 개별 해제에는 같은 함수 참조가 필요하다.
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

// HTML 원문을 사용하므로 이름이나 설명을 바꿔도 JS를 고칠 필요가 없다.
const introLines = document.querySelectorAll("#hello, #home .lead");
let typingTimer;
let restoreIntro = () => {};

function playIntro() {
    restoreIntro();
    if (reduced.matches) return;

    const parts = [];
    const originals = [];
    introLines.forEach(line => {
        const original = [...line.childNodes];
        const visual = document.createElement("span");
        visual.setAttribute("aria-hidden", "true");
        original.forEach(node => visual.append(node.cloneNode(true)));
        const accessible = document.createElement("span");
        accessible.className = "sr-only";
        accessible.textContent = line.innerText.replace(/\n/g, " ");
        originals.push(() => line.replaceChildren(...original));
        line.replaceChildren(accessible, visual);

        // 아직 읽지 않은 부분도 자리를 차지해 버튼과 그림이 움직이지 않는다.
        const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(node => {
            if (!node.textContent.trim()) return;
            const letters = Array.from(node.textContent);
            const typed = document.createElement("span");
            const pending = document.createElement("span");
            pending.className = "pending";
            pending.textContent = node.textContent;
            const name = node.parentElement.closest("em");
            name?.classList.add("waiting");
            node.replaceWith(typed, pending);
            parts.push({ letters, typed, pending, name, delay: line.id === "hello" ? 85 : 43 });
        });
    });

    restoreIntro = () => {
        clearTimeout(typingTimer);
        originals.forEach(restore => restore());
        restoreIntro = () => {};
    };
    let part = 0;
    let count = 0;
    function tick() {
        if (part === parts.length || reduced.matches) {
            restoreIntro();
            return;
        }
        const { letters, typed, pending, name, delay } = parts[part];
        name?.classList.remove("waiting");
        typed.classList.add("typing");
        count++;
        typed.textContent = letters.slice(0, count).join("");
        pending.textContent = letters.slice(count).join("");
        if (count === letters.length) {
            typed.classList.remove("typing");
            part++;
            count = 0;
        }
        typingTimer = setTimeout(tick, delay);
    }
    tick();
}

playIntro();
document.querySelector(".brand").addEventListener("click", () => {
    if (window.scrollY < 2) playIntro();
    else {
        restoreIntro();
        typingTimer = setTimeout(playIntro, 600);
        restoreIntro = () => clearTimeout(typingTimer);
    }
});
reduced.addEventListener("change", () => restoreIntro());
