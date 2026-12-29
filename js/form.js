"use strict";

const contactForm = document.querySelector("#contact-form");
const fields = [...contactForm.querySelectorAll("input, textarea")];
const result = document.querySelector("#result");
const submit = contactForm.querySelector("button");
const requiredMessages = {
    name: "이름을 입력해 주세요.",
    email: "이메일을 입력해 주세요.",
    message: "메시지를 입력해 주세요."
};
const configured = /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9_-]+\/?$/.test(FORMSPREE_URL.trim());
const formState = { errors: {}, sending: false };

if (configured) {
    document.querySelector("#form-note").textContent =
        "궁금한 점이나 하고 싶은 말을 남겨 주세요. 보내기를 누르면 이름, 이메일, 메시지가 Formspree를 통해 전달돼요.";
    submit.textContent = "메시지 보내기";
}
submit.disabled = false;

function validate(field) {
    const value = field.value.trim();
    let error = "";
    if (!value) error = requiredMessages[field.id];
    else if (field.type === "email" &&
        (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
        error = "올바른 이메일 주소를 입력해 주세요.";
    }
    formState.errors[field.id] = error;
    document.querySelector(`#${field.id}-error`).textContent = formState.errors[field.id];
    field.setAttribute("aria-invalid", String(Boolean(error)));
    return !error;
}

contactForm.addEventListener("input", event => {
    validate(event.target);
    result.textContent = "";
    result.classList.remove("error");
});

function setSending(sending) {
    formState.sending = sending;
    submit.disabled = sending;
    fields.forEach(field => { field.readOnly = sending; });
    submit.textContent = sending ? "전송 중…" : "메시지 보내기";
}

contactForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (formState.sending) return;
    result.textContent = "";
    result.classList.remove("error");
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) {
        invalid[0].focus();
        return;
    }
    if (!configured) {
        result.textContent = "입력 확인 완료! 현재는 이메일이 전송되지 않아요.";
        return;
    }

    // 수신처가 설정된 경우에만 전송한다. 실패 시 사용자가 쓴 내용을 유지한다.
    const data = new FormData(contactForm);
    fields.forEach(field => data.set(field.name, field.value.trim()));
    setSending(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
        const response = await fetch(FORMSPREE_URL.trim(), {
            method: "POST",
            headers: { Accept: "application/json" },
            body: data,
            signal: controller.signal
        });
        if (!response.ok) throw new Error("delivery");
        const body = await response.json();
        if (body.ok === false || body.errors?.length) throw new Error("delivery");
        result.textContent = "메시지가 접수됐어요. 고맙습니다!";
        contactForm.reset();
    } catch {
        result.classList.add("error");
        result.textContent = "접수를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.";
    } finally {
        clearTimeout(timer);
        setSending(false);
    }
});
