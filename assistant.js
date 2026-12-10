// Интерфейс публичного ИИ-представителя. Секреты остаются на Worker.
(() => {
  const endpoint = "https://andrew-portfolio-api.6088581.workers.dev";
  const section = document.getElementById("assistant");
  const form = document.getElementById("ai-form");
  const input = document.getElementById("ai-question");
  const answer = document.getElementById("ai-answer");
  const status = document.getElementById("ai-status");
  const requestButtons = () => [...section.querySelectorAll("button:not(#ai-close)")];
  const launcher = document.getElementById("ai-launcher");
  const close = document.getElementById("ai-close");
  const prompts = section.querySelector(".ai-prompts");
  const contextLabel = document.getElementById("ai-context-label");
  let busy = false, context = "", lastTrigger = null;
  const suggestions = {
    general: ["Какой у Андрея практический опыт?", "Какие задачи ему можно доверить?", "Как он использует ИИ в работе?", "В каком направлении хочет развиваться?"],
    project: ["Зачем создавался проект?", "Что уже реализовано?", "Какие трудности возникли и чему научился Андрей?"],
    skill: ["Где Андрей применял этот навык?", "Какие инструменты использует?", "Какой уровень практического опыта подтверждён?"],
    experience: ["Чем Андрей занимается на работе?", "Какой опыт диагностики и тестирования у него есть?", "Какие задачи он решает самостоятельно?"]
  };
  function openPanel(trigger, kind = "general", label = "Обо мне", detail = "") {
    lastTrigger = trigger;
    section.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!busy) {
      if (context !== detail) { answer.hidden = true; answer.textContent = ""; input.value = ""; }
      context = detail;
      contextLabel.textContent = label;
      prompts.replaceChildren(...(suggestions[kind] || suggestions.general).map(question => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = question;
        button.addEventListener("click", () => { input.value = question; ask(question); });
        return button;
      }));
    }
    close.focus({preventScroll:true});
  }
  function closePanel() {
    section.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    (lastTrigger && lastTrigger.isConnected ? lastTrigger : launcher).focus({preventScroll:true});
  }
  launcher.hidden = false;
  launcher.addEventListener("click", () => section.hidden ? openPanel(launcher) : closePanel());
  close.addEventListener("click", closePanel);
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !section.hidden) closePanel(); });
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
    const fullQuestion = context ? "Контекст: " + context + "\nВопрос посетителя: " + question : question;
    if (fullQuestion.length > 1000) { answer.hidden = false; answer.textContent = "Сократите вопрос, пожалуйста."; return; }
    busy = true;
    requestButtons().forEach(button => button.disabled = true);
    input.readOnly = true;
    state("busy", "Анализирую вопрос");
    answer.hidden = false;
    answer.textContent = "Подготавливаю ответ…";
    try {
      const response = await fetch(endpoint + "/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({question:fullQuestion}),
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
      requestButtons().forEach(button => button.disabled = false);
    }
  }
  form.addEventListener("submit", event => {event.preventDefault(); ask(input.value);});
  // Все точки входа открывают один помощник без перехода по якорю.
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href="#assistant"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPanel(link, link.dataset.contextKind, link.dataset.contextLabel, link.dataset.contextQuestion);
  });
  // Начальные вопросы работают также при прямом открытии панели.
  if (location.hash === "#assistant") openPanel(launcher);
  checkStatus();
})();
