// Публичные данные остаются в profile.json. Схемы — концептуальные иллюстрации, не доказательства реализации.
const make=(tag,content,cls)=>{const node=document.createElement(tag);if(content!=null)node.textContent=content;if(cls)node.className=cls;return node;};
const order=["Проекты","Инженерные компетенции","Профессиональный опыт","Образование и обучение","Исследования и развитие"];
const ids={"Проекты":"projects","Инженерные компетенции":"skills","Профессиональный опыт":"experience","Образование и обучение":"education","Исследования и развитие":"research"};
const flows={"StaffMobile":["Кадровые данные","Сервер / роли","Мобильное приложение","GIS"],"Две души":["Опросы","Хранилище","Сравнение","Взаимодействие"],"Obsidian Code Linker":["Исходный код","Индексация","Связи","Obsidian"],"Immersive Engineering Workspace":["Компьютер","Интеграция","XR-гарнитура"],"AI Tech Radar":["Источники","ИИ-анализ","Материал","Telegram"]};
const skillCodes={"Разработка ПО":"BUILD / 01","Тестирование и автоматизация":"VERIFY / 02","Техническая документация":"DOCUMENT / 03","Системное администрирование":"OPERATE / 04","Информационная безопасность":"PROTECT / 05","Инженерная среда":"ORGANIZE / 06"};
function flowFor(title){const labels=flows[title];if(!labels)return null;const wrap=make("div");wrap.append(make("div","Концептуальная схема","flow-caption"));const flow=make("div",null,"project-flow");flow.setAttribute("role","img");flow.setAttribute("aria-label",labels.join(" — "));labels.forEach((label,index)=>{if(index){const arrow=make("span","→","flow-arrow");arrow.setAttribute("aria-hidden","true");flow.append(arrow);}flow.append(make("span",label,"flow-node"));});wrap.append(flow);return wrap;}
async function loadProfile(){
  const response=await fetch("./profile.json");if(!response.ok)throw new Error("HTTP "+response.status);const data=await response.json();
  for(const [id,value] of Object.entries({name:data.name,role:data.role,intro:data.intro,bio:data.about})){document.getElementById(id).textContent=value;}
  const container=document.getElementById("sections"),fragment=document.createDocumentFragment();
  const rank=title=>{const i=order.indexOf(title);return i<0?order.length:i;};
  [...data.sections].sort((a,b)=>rank(a.title)-rank(b.title)).forEach((section,index)=>{
    const block=make("section");block.id=ids[section.title]||"section-"+(index+1);
    const heading=make("div",null,"section-header"),headingText=make("div");
    headingText.append(make("p",String(index+2).padStart(2,"0")+" / ENGINEERING","eyebrow"),make("h2",section.title));heading.append(headingText);
    if(section.title==="Проекты")heading.append(make("span",String(section.cards.length).padStart(2,"0")+" / PROJECTS","section-count"));block.append(heading);
    const projects=section.title==="Проекты",skills=section.title==="Инженерные компетенции";
    const grid=make("div",null,"grid"+(projects?" project-grid":skills?" skill-grid":""));
    for(const card of section.cards){
      const item=make("article",null,"card"+(projects?" project-card":skills?" skill-card":""));
      if(skills&&skillCodes[card.title])item.append(make("div",skillCodes[card.title],"skill-code"));
      if(card.subtitle)item.append(make("p",card.subtitle,"subtitle"));
      item.append(make("h3",card.title));
      if(projects){const flow=flowFor(card.title);if(flow)item.append(flow);}
      if(card.description)item.append(make("p",card.description));
      if(card.items){const list=make("ul");for(const value of card.items)list.append(make("li",value));item.append(list);}
      if(card.tags){const tags=make("div",null,"tags");for(const value of card.tags)tags.append(make("span",value,"tag"));item.append(tags);}
      grid.append(item);
    }
    block.append(grid);fragment.append(block);
  });
  container.replaceChildren(fragment);
  const links=document.getElementById("links");links.replaceChildren(...data.contacts.map(contact=>{const link=make("a",contact.label);const url=new URL(contact.url);if(url.protocol==="https:")link.href=url.href;return link;}));
  if(location.hash){const target=document.getElementById(location.hash.slice(1));if(target&&container.contains(target))target.scrollIntoView();}
}
loadProfile().catch(()=>{const loading=document.getElementById("loading");if(loading)loading.textContent="Не удалось загрузить данные. Обновите страницу или воспользуйтесь контактами ниже.";});
