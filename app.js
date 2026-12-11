// Публичные данные остаются в profile.json; карточки ведут к общему консультанту.
const make=(tag,content,cls)=>{const node=document.createElement(tag);if(content!=null)node.textContent=content;if(cls)node.className=cls;return node;};
const order=["Профессиональный опыт","Проекты","Инженерные компетенции","Образование и обучение","Исследования и развитие"];
const ids={"Проекты":"projects","Инженерные компетенции":"skills","Профессиональный опыт":"experience","Образование и обучение":"education","Исследования и развитие":"research"};
async function loadProfile(){
  const response=await fetch("./profile.json");if(!response.ok)throw new Error("HTTP "+response.status);const data=await response.json();
  for(const [id,value] of Object.entries({name:data.name,role:data.role,intro:data.intro,bio:data.about})){document.getElementById(id).textContent=value;}
  const container=document.getElementById("sections"),fragment=document.createDocumentFragment();
  const rank=title=>{const i=order.indexOf(title);return i<0?order.length:i;};
  [...data.sections].sort((a,b)=>rank(a.title)-rank(b.title)).forEach((section,index)=>{
    const block=make("section");block.id=ids[section.title]||"section-"+(index+1);
    const heading=make("div",null,"section-header"),headingText=make("div");
    headingText.append(make("h2",section.title==="Проекты"?"Над чем я работаю":section.title==="Инженерные компетенции"?"Что умею":section.title==="Исследования и развитие"?"Что изучаю":section.title));heading.append(headingText);
    block.append(heading);
    const projects=section.title==="Проекты",skills=section.title==="Инженерные компетенции";
    const grid=make("div",null,"grid"+(projects?" project-grid":skills?" skill-grid":""));
    for(const card of section.cards){
      const item=make("article",null,"card"+(projects?" project-card":skills?" skill-card":""));
      
      if(skills){const link=make("a",card.title,"skill-chip");link.href="#assistant";link.dataset.contextLabel=card.title;link.dataset.contextKind="skill";link.dataset.contextQuestion=`Расскажи о навыках Андрея: ${card.title}. Какие есть практические примеры?`;grid.append(link);continue;}
      if(card.subtitle)item.append(make("p",card.subtitle,"subtitle"));
      item.append(make("h3",card.title));
      
      if(card.description&&!skills)item.append(make("p",card.description));
      if(card.items&&section.title!=="Профессиональный опыт"){const list=make("ul");for(const value of card.items)list.append(make("li",value));item.append(list);}
      if(card.tags&&!projects&&!skills){const tags=make("div",null,"tags");for(const value of card.tags)tags.append(make("span",value,"tag"));item.append(tags);}
      if(projects||skills||section.title==="Профессиональный опыт"){const link=make("a",projects?"Обсудить проект с ИИ":skills?card.title:"Спросить о моём опыте","card-link ai-context-link");link.href="#assistant";link.dataset.contextLabel=card.title;link.dataset.contextKind=projects?"project":"experience";link.dataset.contextQuestion=projects?`Расскажи о проекте «${card.title}» (${card.project_name||card.title}): замысел, что реализовано, какие сложности и уроки известны. Не выдумывай неизвестное.`:`Расскажи об опыте Андрея: ${card.title}. Приведи известные примеры и не выдумывай неизвестное.`;item.append(link);}
      grid.append(item);
    }
    block.append(grid);fragment.append(block);
  });
  container.replaceChildren(fragment);
  const links=document.getElementById("links");links.replaceChildren(...data.contacts.map(contact=>{const link=make("a",contact.label);const url=new URL(contact.url);if(url.protocol==="https:")link.href=url.href;return link;}));
  preparePrint(data);
  if(location.hash){const target=document.getElementById(location.hash.slice(1));if(target&&container.contains(target))target.scrollIntoView();}
}
loadProfile().catch(()=>{const loading=document.getElementById("loading");if(loading)loading.textContent="Не удалось загрузить данные. Обновите страницу или воспользуйтесь контактами ниже.";});

 // Печатная версия строится из того же публичного профиля, без истории чата.
function preparePrint(data){
  const root=document.getElementById("print-resume");
  const heading=make("div",null,"print-heading");
  heading.append(make("h1",data.name),make("p",data.role,"print-role"),make("p",data.intro));
  const contact=make("p",null,"print-contact");
  for(const entry of data.contacts){
    const url=new URL(entry.url);
    if(url.protocol!=="https:")continue;
    const link=make("a",entry.label+": "+url.href);link.href=url.href;
    contact.append(link);
  }
  heading.append(contact);
  const fragment=document.createDocumentFragment();fragment.append(heading);
  const rank=title=>{const i=order.indexOf(title);return i<0?order.length:i;};
  for(const section of [...data.sections].sort((a,b)=>rank(a.title)-rank(b.title))){
    const block=make("section",null,"print-section");block.append(make("h2",section.title));
    for(const card of section.cards){
      const item=make("div",null,"print-item");item.append(make("h3",card.title));
      if(card.subtitle)item.append(make("p",card.subtitle,"print-subtitle"));
      if(card.description)item.append(make("p",card.description));
      if(card.items){const list=make("ul");for(const value of card.items)list.append(make("li",value));item.append(list);}
      if(card.tags)item.append(make("p",card.tags.join(" · "),"print-tags"));
      block.append(item);
    }
    fragment.append(block);
  }
  root.replaceChildren(fragment);
  const button=document.getElementById("pdf-export");
  button.disabled=false;
  button.addEventListener("click",()=>window.print());
}
