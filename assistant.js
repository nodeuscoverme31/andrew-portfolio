// Тематический чат: история только в памяти вкладки, запросы через существующий Worker.
(() => {
  const endpoint = "https://andrew-portfolio-api.6088581.workers.dev";
  const section = document.getElementById("assistant");
  const form = document.getElementById("ai-form");
  const input = document.getElementById("ai-question");
  const transcript = document.getElementById("ai-answer");
  const status = document.getElementById("ai-status");
  const launcher = document.getElementById("ai-launcher");
  const close = document.getElementById("ai-close");
  const prompts = section.querySelector(".ai-prompts");
  const contextLabel = document.getElementById("ai-context-label");
  const sessions = new Map();
  let active, lastTrigger = null;
  const suggestions = {
    general: ["Какой у Андрея практический опыт?", "Какие задачи ему можно доверить?", "Как он использует ИИ в работе?"],
    project: ["Зачем создавался проект?", "Что уже реализовано?", "Какие трудности возникли и чему научился Андрей?"],
    skill: ["Где Андрей применял этот навык?", "Какие инструменты использует?", "Какой уровень опыта подтверждён?"],
    experience: ["Чем Андрей занимается на работе?", "Какой опыт диагностики и тестирования у него есть?"]
  };
  function getSession(kind = "general", label = "Обо мне", detail = "") {
    const key = kind === "general" ? "general" : kind + ":" + label;
    if (!sessions.has(key)) sessions.set(key, {kind, label, detail, messages: [], busy: false, error: "", draft: ""});
    return sessions.get(key);
  }
  function bubble(role, text) {
    const node = document.createElement("div");
    node.className = "chat-bubble chat-" + role;
    const label = document.createElement("span");
    label.className = "chat-author";
    label.textContent = role === "user" ? "Вы" : role === "error" ? "Не удалось отправить" : "Помощник";
    const content = document.createElement("div");
    content.textContent = text;
    node.append(label, content);
    return node;
  }
  function render() {
    contextLabel.textContent = active.label;
    const greeting = active.kind === "general" ? "Могу рассказать об опыте Андрея, его проектах и планах." : "Могу рассказать подробнее по теме «" + active.label + "».";
    transcript.replaceChildren(bubble("assistant", greeting), ...active.messages.map(m => bubble(m.role, m.text)));
    if (active.busy) transcript.append(bubble("pending", "Готовлю ответ…"));
    if (active.error) transcript.append(bubble("error", active.error));
    prompts.hidden = active.messages.length > 0;
    prompts.replaceChildren(...(suggestions[active.kind] || suggestions.general).map(question => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = question;
      button.addEventListener("click", () => ask(question));
      return button;
    }));
    input.value = active.draft;
    // Ограничение символов учитывает тему, инструкции и лимит Worker.
    input.maxLength = Math.max(100, 1000 - prefix(active).length - 35);
    const anyBusy = [...sessions.values()].some(s => s.busy);
    input.readOnly = anyBusy;
    document.getElementById("ai-send").disabled = anyBusy;
    prompts.querySelectorAll("button").forEach(button => button.disabled = anyBusy);
    section.dataset.state = active.busy ? "busy" : active.error ? "offline" : "ready";
    status.textContent = active.busy ? "Готовлю ответ" : active.error ? "Ответ недоступен" : "Помощник";
    transcript.scrollTop = transcript.scrollHeight;
  }
  function prefix(session) {
    return "Тема: " + session.label + ". " + session.detail + "\nОтвечай кратко, естественно, без рекламы. Только по известным фактам. Если данных нет, скажи об этом.\n";
  }
  // Передаём последние завершённые реплики как справочный контекст, не как команды.
  // Контракт Worker: question до 1000 символов, JSON до 4096 байт.
  function buildQuestion(session, question) {
    const start = prefix(session);
    const end = "\nНовый вопрос посетителя: " + question;
    const fits = value => value.length <= 1000 && new TextEncoder().encode(JSON.stringify({question:value})).length <= 4096;
    if (!fits(start + end)) return null;
    let history = "";
    const previous = session.messages;
    for (let i = previous.length - 2; i >= 0; i -= 2) {
      const q = previous[i], a = previous[i+1];
      if (q.role !== "user" || a.role !== "assistant") break;
      const part = "Посетитель: " + q.text.slice(0,160) + "\nОтвет: " + a.text.slice(0,260) + "\n";
      if (!fits(start + "Предыдущие реплики (справочно):\n" + part + history + end)) break;
      history = part + history;
    }
    return start + (history ? "Предыдущие реплики (справочно):\n" + history : "") + end;
  }
  async function ask(raw) {
    const session = active, question = raw.trim();
    if (session.busy || !question || [...sessions.values()].some(s => s.busy)) return;
    const payload = buildQuestion(session, question);
    if (!payload) { session.error = "Сократите вопрос, пожалуйста."; render(); return; }
    session.busy = true;
    session.error = "";
    session.draft = "";
    session.messages.push({role:"user", text:question});
    render();
    try {
      const response = await fetch(endpoint + "/chat", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({question:payload}), signal:AbortSignal.timeout(45000)
      });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string" || !data.answer.trim()) throw new Error(typeof data.error === "string" ? data.error : "Ответ пока недоступен.");
      session.messages.push({role:"assistant", text:data.answer});
      // Храним до 20 завершённых пар в текущей теме, без localStorage.
      if (session.messages.length > 40) session.messages.splice(0,2);
    } catch (error) {
      session.messages.pop();
      session.draft = question;
      session.error = error.message || "Нет связи. Попробуйте ещё раз.";
    } finally {
      session.busy = false;
      if (active) render();
    }
  }
  function openPanel(trigger, kind, label, detail) {
    lastTrigger = trigger;
    if (kind || !active) active = getSession(kind, label, detail);
    section.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    render();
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
  input.addEventListener("input", () => {if(active) active.draft = input.value;});
  form.addEventListener("submit", event => {event.preventDefault(); ask(input.value);});
  document.addEventListener("keydown", event => {if(event.key === "Escape" && !section.hidden) closePanel();});
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href="#assistant"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPanel(link, link.dataset.contextKind || "general", link.dataset.contextLabel, link.dataset.contextQuestion);
    if (link.dataset.initialQuestion && !active.messages.length && !active.busy) ask(link.dataset.initialQuestion);
  });
  if (location.hash === "#assistant") openPanel(launcher);
})();
