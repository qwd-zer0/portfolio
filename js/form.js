"use strict";

// STEP 25. HTML의 required와 type=email은 유지하고, 안내 문구는 직접 표시한다.
const contactForm = document.querySelector("#contact-form");
const fields = contactForm.querySelectorAll("input, textarea");
const resultText = document.querySelector("#result");
const requiredMessages = {
    name: "이름을 입력해 주세요.",
    email: "이메일을 입력해 주세요.",
    message: "메시지를 입력해 주세요.",
};

function validateField(field) {
    const error = document.querySelector(`#${field.id}-error`);
    let message = "";

    if (!field.value.trim()) {
        message = requiredMessages[field.id];
    } else if (field.type === "email" && field.validity.typeMismatch) {
        message = "올바른 이메일 주소를 입력해 주세요.";
    }

    error.textContent = message;
    field.setAttribute("aria-invalid", String(message !== ""));
    return message === "";
}

fields.forEach((field) => {
    const error = document.querySelector(`#${field.id}-error`);
    error.setAttribute("aria-live", "polite");
    field.addEventListener("input", () => {
        resultText.textContent = "";
        validateField(field);
    });
});

contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    fields.forEach(validateField);

    const firstError = contactForm.querySelector('[aria-invalid="true"]');
    if (firstError) {
        resultText.textContent = "";
        firstError.focus();
        return;
    }

    // 실습용 폼이므로 외부로 전송하거나 브라우저에 저장하지 않는다.
    resultText.textContent = "입력 확인 완료! 실제 이메일은 전송되지 않았습니다.";
});

// JS가 정상 연결된 경우에만 브라우저 기본 오류 팝업을 끈다.
contactForm.noValidate = true;
