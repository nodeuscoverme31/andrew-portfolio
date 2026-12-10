// Интерфейс публичного ИИ-представителя. Секреты остаются на Worker.
(() => {
  const endpoint = "https://andrew-portfolio-api.6088581.workers.dev";
  const section = document.getElementById("assistant");
  const form = document.getElementById("ai-form");
  const input = document.getElementById("ai-question");
  const answer = document.getElementById("ai-answer");
  const status = document.getElementById("ai-status");
  const buttons = [...section.querySelectorAll("button")];
  let busy = false;
  function state(value, label) {
    section.dataset.state = value;
    status.textContent = label;
  }
  async function checkStatus() {
    try {
      const response = await fetch(endpoint + "/", {signal: AbortSignal.timeout(8000)});
      const data = await response.json();
      if (!busy) state(response.ok && data.ai_enabled && data.database && data.rate_limiter ? "ready" : "offline", response.ok && data.ai_enabled && data.database && data.rate_limiter ? "Готов к вопросам" : "Консультант пока недоступен");
    } catch { if (!busy) state("offline", "Нет связи с консультантом"); }
  }
  async function ask(question) {
    question = question.trim();
    if (busy || !question || question.length > 1000) return;
    busy = true;
    buttons.forEach(button => button.disabled = true);
    input.readOnly = true;
    state("busy", "Анализирую вопрос");
    answer.hidden = false;
    answer.textContent = "Подготавливаю ответ…";
    try {
      const response = await fetch(endpoint + "/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({question}),
        signal: AbortSignal.timeout(45000)
      });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string" || !data.answer.trim()) {
        answer.textContent = typeof data.error === "string" ? data.error : "Не удалось получить ответ.";
        state("offline", "Ответ недоступен");
        return;
      }
      answer.textContent = data.answer;
      state("ready", "Готов к вопросам");
      input.value = "";
    } catch {
      answer.textContent = "Не удалось связаться с консультантом. Попробуйте позже или напишите Андрею в Telegram.";
      state("offline", "Нет связи");
    } finally {
      busy = false;
      input.readOnly = false;
      buttons.forEach(button => button.disabled = false);
    }
  }
  form.addEventListener("submit", event => {event.preventDefault(); ask(input.value);});
  section.querySelectorAll("[data-question]").forEach(button => button.addEventListener("click", () => {input.value = button.dataset.question; ask(input.value);}));
  // Ссылки динамических карточек подставляют вопрос, но не расходуют API без отправки посетителем.
  document.addEventListener("click", event => {
    const link = event.target.closest("[data-context-question]");
    if (!link || busy) return;
    input.value = link.dataset.contextQuestion;
    input.focus({preventScroll:true});
  });
  checkStatus();
})();
