const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const topics=[
 {id:'interaction',name:'Human–AI interaction'},
 {id:'safety',name:'AI safety'},
 {id:'health',name:'ML for health'}
]
const initialQuestions=$$('#interests .tagline').map(p=>p.textContent)
const lines=[
 [
  initialQuestions[0],
  "When does AI earn our trust?",
  "What happens when we start asking AI first?",
  "Can AI help us become better decision-makers?",
  "What makes people question an AI’s advice?"
 ],
 [
  initialQuestions[1],
  "What should AI be allowed to do on our behalf?",
  "How can we tell when an AI agent oversteps?",
  "Do safeguards hold up when conditions change?",
  "When should an AI agent stop and ask?"
 ],
 [
  initialQuestions[2],
  "When does risk emerge, and why?",
  "Which early signs should change a patient’s care?",
  "Which signals help us recognize changes in health?",
  "How can we tell when a patient’s risk is changing?"
 ]
]
const lineKey='felix-research-taglines-v2'
let picked=topics.map(()=>0)
try{
 const saved=JSON.parse(localStorage.getItem(lineKey))
 if(Array.isArray(saved)) picked=picked.map((_,i)=>Number.isInteger(saved[i])&&lines[i][saved[i]]?saved[i]:0)
}catch{}
const query=new URLSearchParams(location.search)
if(query.has('design')){
 const url=new URL(location.href)
 url.searchParams.delete('design')
 history.replaceState(null,'',url)
}
let topic=topics.findIndex(t=>t.id===query.get('topic'))
const ids=['about','research','papers','honors','experience','outside','contact']
const current=()=>ids.filter(id=>$('#'+id).getBoundingClientRect().top<=window.innerHeight*.3+50).pop()||'about'
function update(){
 const u=new URL(location.href)
 if(topic<0)u.searchParams.delete('topic')
 else u.searchParams.set('topic',topics[topic].id)
 history.replaceState(null,'',u)
}
// Handle dynamically rendered research buttons without delaying navigation.
const pressTimers=new WeakMap()
function flashPress(event){
 if(event.type==='auxclick' && event.button!==1)return
 const control=event.target.closest('.profiles a, .t-learn, .copy')
 if(!control)return
 clearTimeout(pressTimers.get(control))
 control.classList.add('is-pressed')
 pressTimers.set(control,setTimeout(()=>{
  control.classList.remove('is-pressed')
  pressTimers.delete(control)
 },240))
}
document.addEventListener('click',flashPress,true)
document.addEventListener('auxclick',flashPress,true)

// Listen once for links in both the static page and dynamically rendered dialogs.
// Event data uses site labels, never destination URLs or the email address.
function trackLink(event){
 if(event.button!==(event.type==='auxclick'?1:0))return
 const link=event.target.closest?.('a[href]')
 if(!link)return
 const source=link.closest('footer')?'footer':link.closest('nav')?'nav':
  link.closest('.profiles')?'intro':link.closest('#sheet')?.dataset.kind||'papers'
 if(link.hostname==='doi.org'){
  const work=works.find(item=>item[3]===link.pathname.slice(1))
  if(work)window.fzTrack('publication_click',{paper:work[5],source})
 }else if(link.protocol==='mailto:')window.fzTrack('email_click')
 else if(link.getAttribute('href')==='#contact')window.fzTrack('contact_click',{source})
 else if(link.origin===location.origin && link.pathname.endsWith('/Felix_Zhan_CV.pdf'))window.fzTrack('cv_click',{source})
 else if(link.hostname==='scholar.google.com')window.fzTrack('scholar_click',{source})
 else if(link.hostname==='www.linkedin.com')window.fzTrack('linkedin_click',{source})
}
document.addEventListener('click',trackLink,true)
document.addEventListener('auxclick',trackLink,true)

let markedSection
let gliding=false
function mark(){
 if(gliding)return
 // Honors and Experience share a row on wide screens.
 const visible=current()
 const id=visible==='experience' && matchMedia('(min-width:801px)').matches &&
  location.hash==='#honors' ? 'honors' : visible
 if(id===markedSection)return
 markedSection=id
 $$('nav a').forEach(a=>a.hash==='#'+(id==='papers'?'research':id)?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
function go(id){
 const section=$('#'+id)
 section.scrollIntoView({behavior:'instant'})
 section.focus({preventScroll:true})
 mark()
}
$('nav a[href="#honors"]').addEventListener('click',()=>{
 slideSection($('#honors .awards'),true)
})
$('nav a[href="#experience"]').addEventListener('click',()=>{
 slideSection($('#experience'),true)
})
window.addEventListener('hashchange',mark)
const mobileMenu=matchMedia('(max-width:760px)')
const menuButton=$('.hamb'), sectionNav=$('#sections')
function setMenu(open){
 sectionNav.inert=mobileMenu.matches && !open
 sectionNav.classList.toggle('open',open)
 menuButton.setAttribute('aria-expanded',String(open))
 menuButton.textContent=open?'Close':'Menu'
}
function closeMenus(){
 if(sectionNav.classList.contains('open'))setMenu(false)
}
setMenu(false)
function showLine(i){
 const block=$$('.interest')[i]
 block.querySelector('.tagline').textContent=lines[i][picked[i]]
 block.querySelector('output').textContent=(picked[i]+1)+' / '+lines[i].length
 try{localStorage.setItem(lineKey, JSON.stringify(picked))}catch{}
}
function compare(active){
 $('#compareTools').hidden=!active
 $('#interests').classList.toggle('comparing',active)
}
$('#resetLines').onclick=()=>{picked.fill(0);topics.forEach((_,i)=>showLine(i))}
$('#finishLines').onclick=()=>{compare(false);$('#interests').scrollIntoView({block:'start'});$('#interests .interest:not([hidden]) .t-learn').focus({preventScroll:true})}
menuButton.onclick=()=>{
 const open=!sectionNav.classList.contains('open')
 setMenu(open)
 if(open)sectionNav.querySelector('a').focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape' && $('nav').classList.contains('open')){
  closeMenus()
  $('.hamb').focus()
 }
})
document.addEventListener('click',e=>{
 if(!e.target.closest('.hamb'))closeMenus()
})
document.addEventListener('focusin',e=>{
 if(!e.target.closest('header'))closeMenus()
})
mobileMenu.addEventListener('change',()=>setMenu(false))
function render(){
 $('#interests').innerHTML=topics.map((t,i)=>`<article class="interest">
 <div class="question"><h3>${t.name}</h3>
 <p class="tagline" aria-live="polite">${lines[i][picked[i]]}</p>
 <div class="compareLine">
 <button data-step="-1" aria-label="Previous tagline for ${t.name}">←</button>
 <output>${picked[i]+1} / ${lines[i].length}</output>
 <button data-step="1" aria-label="Next tagline for ${t.name}">→</button>
 </div></div>
 <button class="t-learn" data-show="${i}" aria-haspopup="dialog" aria-label="Learn more about ${t.name}"><span class="t-learn-label">Learn more</span><span class="t-learn-chevron" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path class="t-learn-arm t-learn-arm-top" d="M6 4L10 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          <path class="t-learn-arm t-learn-arm-bot" d="M10 8L6 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span></button></article>`).join('')
 $$('[data-step]').forEach(btn=>btn.onclick=()=>{
  const i=+btn.closest('.interest').querySelector('[data-show]').dataset.show
  picked[i]=(picked[i]+lines[i].length+Number(btn.dataset.step))%lines[i].length
  showLine(i)
 })
 $$('[data-show]').forEach(b=>b.onclick=()=>showTopic(+b.dataset.show))
 filter()
}
window.addEventListener('popstate',()=>{
 const params=new URLSearchParams(location.search)
 const choice=topics.findIndex(t=>t.id===params.get('topic'))
 if(topic!==choice){topic=choice;filter()}
})
// Keep IDs stable so saved selections still refer to the same papers.
const featured=works.flatMap((work,i)=>work[2]>=2021?[i]:[])
const originalPapers=panels.map(panel=>panel.dois
 .map(doi=>works.findIndex(w=>w[3]===doi)).filter(i=>featured.includes(i)))
function currentProjects(area){
 const projects=new Map()
 for(const panel of area<0?panels:[panels[area]]){
  for(const [name,info,title,description] of panel.projects){
   if(title&&!projects.has(name))projects.set(name,{title,description,credit:info.replace(/ · ongoing$/,' · Ongoing')})
  }
 }
 return [...projects.values()]
}
const overrideKey='felix-panel-paper-overrides'
let overrides=topics.map(()=>false)
try{
 const saved=JSON.parse(localStorage.getItem(overrideKey))
 if(Array.isArray(saved)&&saved.length===topics.length)overrides=saved.map(Boolean)
}catch{}
const key='felix-paper-choices-1'
let choices=originalPapers
try{
 const data=JSON.parse(localStorage.getItem(key))
 if(Array.isArray(data)&&data.length===topics.length&&data.every(row=>Array.isArray(row)&&row.every(i=>Number.isInteger(i)&&works[i]))){
  choices=data.map((row,i)=>{
   const recent=row.filter(id=>featured.includes(id))
   return row.length&&!recent.length?originalPapers[i]:recent
  })
 }
}catch{}
const sheet=$('#sheet')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
// Header jumps use a shorter version of the landing-page easing.
function glideToSection(event){
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
 if(reduceMotion.matches)return
 const hash=event.currentTarget.hash
 const section=$(hash)
 if(!section)return
 event.preventDefault()
 const start=scrollY
 const margin=parseFloat(getComputedStyle(section).scrollMarginTop)||0
 const target=start+section.getBoundingClientRect().top-margin
 const distance=Math.max(0,Math.min(target,document.documentElement.scrollHeight-innerHeight))-start
 const headerLink=event.currentTarget.closest('header')
 const duration=headerLink
  ? Math.min(980,550+Math.sqrt(Math.abs(distance))*6.2)
  : Math.min(1050,560+Math.sqrt(Math.abs(distance))*7)
 let began
 if(location.hash!==hash)history.pushState(null,'',hash)
 if(Math.abs(distance)<1){go(section.id);return}
 const trip=new AbortController()
 gliding=true
 document.body.classList.add('gliding')
 function finish(){
  trip.abort()
  gliding=false
  document.body.classList.remove('gliding')
 }
 let frame
 function cancel(){
  cancelAnimationFrame(frame)
  finish()
  mark()
 }
 for(const type of ['wheel','touchstart','pointerdown','keydown','popstate','resize','pagehide']){
  window.addEventListener(type,cancel,{passive:true,signal:trip.signal})
 }
 function step(now){
  began ??= now
  const t=(now-began)/duration
  if(t>=1||reduceMotion.matches){
   finish()
   go(section.id)
   return
  }
  // Peak just before halfway so the destination has more time to settle.
  const u=headerLink ? t+.18*t*(1-t)+.32*t*t*(1-t)*(1-t) : t
  const eased=u*u*u*(10+u*(6*u-15))
  window.scrollTo({top:start+distance*eased,behavior:'instant'})
  frame=requestAnimationFrame(step)
 }
 frame=requestAnimationFrame(step)
}
$$('header .logo, #sections a[href^="#"], .profiles a[href="#contact"],.research-cue').forEach(link=>link.addEventListener('click',glideToSection))
// Let native details handle keyboard activation and the final open state.
// Measure the visible height first so a second click can reverse mid-slide.
const slides=new WeakMap()
function slideSection(section,expand){
 const list=section.querySelector(':scope > ul')
 const previous=slides.get(section)
 if((previous?.expand ?? section.open)===expand)return
 const from=section.open?list.getBoundingClientRect().height:0
 previous?.animation.cancel()
 const finish=()=>{
  section.open=expand
  section.removeAttribute('data-sliding')
  list.inert=false
  slides.delete(section)
 }
 if(reduceMotion.matches||!list.animate){finish();return}
 section.open=true
 section.dataset.sliding=expand?'open':'close'
 list.inert=!expand
 const to=expand?list.getBoundingClientRect().height:0
 const animation=list.animate([{height:from+'px'},{height:to+'px'}],{
  duration:expand?280:240,easing:'cubic-bezier(.25,.1,.25,1)',fill:'both'
 })
 slides.set(section,{animation,expand})
 animation.onfinish=()=>{
  if(slides.get(section)?.animation!==animation)return
  finish()
  animation.cancel()
 }
}
$$('details > summary').forEach(summary=>{
 const section=summary.parentElement
 summary.addEventListener('click',event=>{
  event.preventDefault()
  slideSection(section,!(slides.get(section)?.expand ?? section.open))
 })
})
let activePicker
function makePicker(root,id,label,includeAll,onSelect){
 const names=topics.map(t=>t.name)
 if(includeAll) names.unshift('All areas')
 const offset=includeAll?1:0
 const listId=id+'List'
 root.innerHTML=`<button type="button" id="${id}" class="pickTrigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="${listId}">
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"><path d="M2 4.5h14M4.5 9h9M7 13.5h4"/></svg>
  <span class="pickText"></span>
  <svg class="caret" aria-hidden="true" width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M3.5 6 8 10.5 12.5 6"/></svg>
 </button>
 <div role="listbox" class="pickList" id="${listId}" aria-label="${label}" inert>
 ${names.map((name,n)=>`<button tabindex="-1" type="button" class="pickRow" role="option" data-area="${n-offset}">
 <span class="tick" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="m3 8 3.2 3.2L13 4.7"/></svg></span>
 <span>${name}</span><small></small></button>`).join('')}
 </div>`
 const trigger=root.querySelector('.pickTrigger'), text=root.querySelector('.pickText')
 const list=root.querySelector('.pickList'), rows=[...list.children]
 let selected=0
 function set(value){
  selected=value+offset
  if(text.textContent!==names[selected]){
   text.textContent=names[selected]
   if(includeAll){
    text.dataset.short=['All areas','Interaction','Safety','Health'][selected]
   }
   trigger.setAttribute('aria-label',label+', '+names[selected])
   if(root.isConnected&&!reduceMotion.matches)text.animate([{opacity:.3},{opacity:1}],{duration:160,easing:'ease-out'})
  }
  rows.forEach((el,i)=>{
   el.setAttribute('aria-selected',selected===i)
   if(includeAll) el.querySelector('small').textContent=currentProjects(i-1).length+(i?choices[i-1].length:featured.length)
  })
 }
 function place(){
  const rect=trigger.getBoundingClientRect()
  const top=sheet.open?$('.sheetHead').getBoundingClientRect().bottom:$('header').offsetHeight
  const bottom=sheet.open?sheet.getBoundingClientRect().bottom:innerHeight
  const above=rect.top-top-12, below=bottom-rect.bottom-12
  const up=below<list.scrollHeight+2&&above>below
  list.classList.toggle('up',up)
  list.style.maxHeight=Math.max(86,up?above:below)+'px'
 }
 function focusRow(i){
  rows[i].focus({preventScroll:true})
  const y=rows[i].offsetTop
  if(y<list.scrollTop)list.scrollTop=y-5
  else if(y+rows[i].offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=y+rows[i].offsetHeight-list.clientHeight+5
 }
 function close(restore=false){
  if(restore)trigger.focus({preventScroll:true})
  trigger.setAttribute('aria-expanded','false')
  root.classList.remove('expanded')
  list.inert=true
  if(activePicker?.root===root)activePicker=null
 }
 function open(){
  activePicker?.close()
  closeMenus()
  activePicker={root,close,place}
  place()
  list.inert=false
  trigger.setAttribute('aria-expanded','true')
  root.classList.add('expanded')
  focusRow(selected)
 }
 trigger.onclick=()=>list.inert?open():close(true)
 trigger.onkeydown=e=>{
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();open()}
 }
 rows.forEach((row,i)=>{
  row.onclick=()=>{
   const changed=selected!==i
   set(i-offset)
   close(true)
   if(changed)onSelect(i-offset)
  }
  row.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return}
   if(e.key==='Tab'){close(true);return}
   const n=rows.length
   const next={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key]??(e.key.length===1&&e.key!==' '?names.findIndex(a=>a.toLowerCase().startsWith(e.key.toLowerCase())):-1)
   if(next>=0){e.preventDefault();focusRow(next)}
  }
 })
 return {set}
}
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 if(activePicker&&!activePicker.root.contains(e.target))activePicker.close()
})
window.addEventListener('resize',()=>activePicker?.place())
sheet.addEventListener('close',()=>activePicker?.close())
const areaPicker=makePicker($('#papers .topicPicker'),'areas','Filter projects and publications by research area',true,value=>{
 topic=value;update();filter()
 window.fzTrack('research_filter',{topic:topics[value]?.id||'all'})
 if(!reduceMotion.matches)$('#list').animate([{opacity:.25,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0)'}],{duration:250,easing:'cubic-bezier(.22,1,.36,1)'})
})
const paperImages={
  "10.1038/s44184-026-00237-y": "https://media.springernature.com/lw685/springer-static/image/art%3A10.1038%2Fs44184-026-00237-y/MediaObjects/44184_2026_237_Fig1_HTML.png",
  "10.1038/s41598-026-48501-7": "https://media.springernature.com/lw685/springer-static/image/art%3A10.1038%2Fs41598-026-48501-7/MediaObjects/41598_2026_48501_Fig1_HTML.png",
  "10.3389/fnmol.2025.1686023": "https://www.frontiersin.org/files/Articles/1686023/xml-images/fnmol-18-1686023-g002.webp",
  "10.1007/s00521-025-11220-7": "https://media.springernature.com/lw685/springer-static/image/art%3A10.1007%2Fs00521-025-11220-7/MediaObjects/521_2025_11220_Fig1_HTML.png",
  "10.1109/ACCESS.2019.2943446": "https://ieeexplore.ieee.org/ielx7/6287639/8600701/8847395/graphical_abstract/access-gagraphic-2943446.jpg",
  "10.1109/ACCESS.2020.2990607": "https://ieeexplore.ieee.org/ielx7/6287639/8948470/9078797/graphical_abstract/access-gagraphic-2990607.jpg"
}
// Inline citations in Experience share the same figures and metadata as the paper list.
document.querySelectorAll('.experience template').forEach(template=>{
 for(const link of template.content.querySelectorAll('a[href^="https://doi.org/"]')){
  const work=works.find(item=>item[3]===link.pathname.slice(1))
  if(!work)continue
  const [title,venue,year,doi]=work
  Object.assign(link.dataset,{og:paperImages[doi] || 'paper',ogFit:'contain',ogTitle:title,ogSite:venue,ogYear:year})
  link.target='_blank'
  link.rel='noopener noreferrer'
 }
})
function paper(i,detail=false){
 const [title,venue,year,doi]=works[i]
 const tag=detail?'h4':'h5'
 return `<a class="paper" href="https://doi.org/${doi}" data-og="${paperImages[doi] || 'paper'}" data-og-fit="contain" data-og-title="${title}" data-og-site="${venue}" ${detail?'target="_blank" rel="noopener noreferrer"':''}><div><${tag}>${title}</${tag}><span class="byline">${works[i][6]}</span><small>${detail?'<em>'+venue+'</em>':venue}, ${year}</small></div><span class="arr" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.55"><path d="M3 15 14 4M4 4H14V14"/></svg></span></a>`
}
function filter(){
 areaPicker.set(topic)
 const selected=topic<0?featured:choices[topic]
 const ongoing=currentProjects(topic)
 const projects=ongoing.map(({title,description,credit})=>
  `<li><h5>${title}</h5><p>${description}</p><small>${credit}</small></li>`).join('')
 const publications=selected.map(i=>paper(i)).join('')
 $('#list').innerHTML=
  `<div class="currentWork" style="--rows:${ongoing.length+1}"><h4>Projects &amp; manuscripts</h4><ul>${projects}</ul></div>`+
  (publications?`<div class="publishedWork" style="--rows:${selected.length+1}"><h4>Published papers</h4>${publications}</div>`:'')
 mark()
}
function display(title,html,kind='research',date='',issuer=''){
 sheet.dataset.kind=kind
 $('#sheetName').textContent=title
 $('#sheetIssuer').textContent=issuer
 $('#sheetDate').textContent=date
 $('#sheetBody').innerHTML=html
 sheet.showModal()
 sheet.scrollTop=0
}
function showTopic(i){
 const panel=panels[i]
 const publications=overrides[i]?choices[i]:originalPapers[i]
 const projects=panel.projects.map(([name,info])=>
  `<li><div class="projectName">${name}</div><small>${info}</small></li>`)
 const links=publications.map(j=>`<li>${paper(j,true)}</li>`)
 display(panel.title,panel.paragraphs.map(p=>`<p>${p}</p>`).join('')+
  `<h3>Selected work</h3><ul class="workList">${projects.join('')}${links.join('')}</ul>`)
 window.fzTrack('research_expand',{topic:topics[i].id})
}
$$('.job').forEach(button=>button.onclick=()=>{
 const title=button.dataset.dialogTitle || button.querySelector('.jobOrg').textContent
 const date=button.querySelector('.jobDate').textContent
 const copy=button.nextElementSibling.innerHTML
 const honor=button.closest('.awards')
 display(title,copy,honor?'honor':'experience',date,button.dataset.issuer)
 if(honor)window.fzTrack('honor_expand',{award:button.dataset.issuer||title})
 else window.fzTrack('experience_expand',{organization:title})
})

// Keep the modal in the top layer until its backdrop and content finish fading.
async function dismissSheet(){
 if(!sheet.open || sheet.classList.contains('closing'))return
 activePicker?.close()
 sheet.classList.add('closing')
 if(!reduceMotion.matches && sheet.getAnimations){
  await Promise.allSettled(sheet.getAnimations().map(animation=>animation.finished))
 }
 sheet.close()
 sheet.classList.remove('closing')
}
$('.dismiss').onclick=dismissSheet
sheet.addEventListener('cancel',e=>{
 e.preventDefault()
 if(activePicker)activePicker.close(true)
 else dismissSheet()
})
sheet.addEventListener('click',e=>{
 if(e.target!==sheet)return
 const r=sheet.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissSheet()
})
function editPapers(){
 const draft=choices.map(x=>[...x])
 const useDraft=[...overrides]
 display('Choose papers by topic',`<p>Choose which publications appear alongside current projects. “All areas” includes every featured paper from 2021 onward. Choices are saved in this browser.</p>
 <div class="topicPicker editorPicker"></div>
 <label class="matchPanel"><input id="matchPanel" type="checkbox">Use this selection in “Learn more” too</label><div id="options"></div><div class="actions"><button id="reset">Reset this topic</button><button id="save">Save choices</button></div><p id="status" role="status"></p>`)
 let editTopic=Math.max(topic,0)
 const picker=makePicker($('.editorPicker'),'editArea','Research area',false,value=>{
  editTopic=value
  draw()
 })
 picker.set(editTopic)
 const draw=()=>{
  const i=editTopic
  $('#matchPanel').checked=useDraft[i]
  $('#matchPanel').onchange=e=>{useDraft[i]=e.target.checked}
  $('#options').innerHTML=featured.map(j=>{const [name,venue,year]=works[j];return `<label><input type="checkbox" ${draft[i].includes(j)?'checked':''}><span><strong>${name}</strong><small>${venue}, ${year}</small></span></label>`}).join('')
  $$('#options input').forEach((el,j)=>el.onchange=()=>{draft[i]=featured.filter((id,k)=>$$('#options input')[k].checked)})
  sheet.scrollTop=0
 }
 $('#reset').onclick=()=>{draft[editTopic]=[...originalPapers[editTopic]];useDraft[editTopic]=false;draw()}
 $('#save').onclick=async()=>{
  overrides=useDraft
  choices=draft
  topic=editTopic
  filter();update()
  try{localStorage.setItem(key,JSON.stringify(choices));localStorage.setItem(overrideKey,JSON.stringify(overrides))}
  catch{$('#status').textContent='Browser storage unavailable. Changes apply to this tab until reload.';return}
  await dismissSheet()
  location.hash='papers';go('papers')
 }
 draw()
}
render()
window.addEventListener('scroll',mark,{passive:true})
window.addEventListener('resize',mark)
const initialHash=location.hash
window.addEventListener('load',()=>{
 // Keep local curation tools accessible without a design menu.
 if(query.get('edit')==='taglines')compare(true)
 if(location.hash===initialHash && ids.includes(initialHash.slice(1)))go(initialHash.slice(1))
 if(query.get('edit')==='papers')editPapers()
 mark()
})
