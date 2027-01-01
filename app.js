(function(){
  'use strict';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const STORAGE_KEY = 'creatordesk_workspace_v1';
  const stages = ['Idea','Research','Script','Recording','Editing','Scheduled','Published'];
  const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const seedIdeas = [
    {id:uid(),title:'What happens when you type a website address?',pillar:'Technology',problem:'People use websites every day but do not understand the journey from browser to server.',takeaway:'Explain DNS, requests, servers and responses with a simple diagram.',angle:'Record a browser demonstration and explain each step using a parcel-delivery analogy.',sources:'MDN Web Docs; Cloudflare Learning Center',demand:4,fit:5,unique:4,ease:3,status:'idea',created:Date.now(),seeded:true},
    {id:uid(),title:'How to identify a fake website before entering your details',pillar:'Cybersecurity',problem:'Beginners struggle to recognise phishing pages and misleading web addresses.',takeaway:'Show practical warning signs and safer verification steps.',angle:'Use safe example URLs and demonstrate how to inspect a domain without visiting suspicious links.',sources:'Google Safety Center; CISA guidance',demand:5,fit:5,unique:4,ease:4,status:'idea',created:Date.now(),seeded:true},
    {id:uid(),title:'Frontend vs backend: what is the actual difference?',pillar:'Programming',problem:'New learners hear the terms but cannot picture how the two sides work together.',takeaway:'Explain browser UI, server logic, databases and APIs.',angle:'Build a simple restaurant-ordering analogy and show a request/response diagram.',sources:'MDN Web Docs; official framework documentation',demand:4,fit:5,unique:3,ease:5,status:'idea',created:Date.now(),seeded:true},
    {id:uid(),title:'What is an API? Explained with a real example',pillar:'Programming',problem:'The term API feels abstract to beginners.',takeaway:'Explain how software systems request and exchange data.',angle:'Demonstrate a public API response and translate the JSON into plain language.',sources:'MDN Web Docs; official API documentation',demand:4,fit:5,unique:4,ease:4,status:'idea',created:Date.now(),seeded:true},
    {id:uid(),title:'Five phone privacy settings worth checking',pillar:'Cybersecurity',problem:'People grant permissions without knowing what apps can access.',takeaway:'Show where to review permissions and account privacy.',angle:'Use an Android screen recording and explain the trade-offs of each setting.',sources:'Android Help; Google Safety Center',demand:4,fit:4,unique:3,ease:5,status:'idea',created:Date.now(),seeded:true},
    {id:uid(),title:'What is GitHub and why do developers use it?',pillar:'Programming',problem:'Beginners confuse Git, GitHub, repositories and version control.',takeaway:'Explain the concepts and demonstrate a small repository workflow.',angle:'Use a tiny HTML project and show how a change is tracked.',sources:'GitHub Docs; Pro Git book',demand:4,fit:5,unique:3,ease:4,status:'idea',created:Date.now(),seeded:true}
  ];
  function uid(){return 'cd_'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4)}
  function defaults(){return {settings:{channelName:'Tech Explained',focus:'Technology education',uploadDay:5,uploadTime:'15:00',shortsPlan:'1'},ideas:seedIdeas, pipeline:[], metrics:[], researchNotes:'', guardrails:[], lastResearchQuery:'', remindersEnabled:false, reminders:[], timer:null, createdAt:Date.now()}}
  function load(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(!x||!x.settings)return defaults();return {...defaults(),...x,settings:{...defaults().settings,...x.settings}}}catch(e){return defaults()}}
  let data=load();
  function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(data));renderAll()}
  function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
  function dateLabel(d,opts={weekday:'short',month:'short',day:'numeric'}){return new Intl.DateTimeFormat('en-NG',opts).format(d)}
  function fmtNum(n){return Number(n||0).toLocaleString('en-NG')}
  function scoreIdea(i){const d=Number(i.demand||3),f=Number(i.fit||3),u=Number(i.unique||3),e=Number(i.ease||3);return Math.round((d*0.25+f*0.3+u*0.3+e*0.15)*20)}
  function openModal(title,body,eyebrow='WORKSPACE'){ $('#modalTitle').textContent=title;$('#modalEyebrow').textContent=eyebrow;$('#modalBody').innerHTML=body;$('#modalBackdrop').hidden=false;document.body.style.overflow='hidden'; }
  function closeModal(){ $('#modalBackdrop').hidden=true;document.body.style.overflow=''; }
  $('#closeModal').addEventListener('click',closeModal);$('#modalBackdrop').addEventListener('click',e=>{if(e.target===$('#modalBackdrop'))closeModal()});

  function showPage(name){$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));$$('.nav-item[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===name));$('#pageCrumb').textContent=({overview:'Overview',ideas:'Idea vault',research:'Research lab',studio:'Script studio',pipeline:'Production pipeline',calendar:'Publishing calendar',analytics:'Performance',guardrails:'Quality & policy',settings:'Settings & backup',ai:'CreatorDesk AI',tools:'Timer & reminders'})[name]||name;$('#sidebar').classList.remove('open');if(name==='overview')renderOverview();if(name==='ideas')renderIdeas();if(name==='research')$('#researchNotes').value=data.researchNotes||'';if(name==='pipeline')renderPipeline();if(name==='calendar')renderCalendar();if(name==='tools')renderTimerAndReminders();if(name==='analytics')renderAnalytics();if(name==='guardrails')renderGuardrails();if(name==='settings')renderSettings();window.scrollTo({top:0,behavior:'smooth'})}
  $$('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
  $$('[data-goto]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.goto)));
  $('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
  $('#quickSettings').addEventListener('click',()=>showPage('settings'));

  function openIdeaForm(idea=null){
    const i=idea||{};
    openModal(idea?'Edit idea':'Capture a new idea',`
      <form id="ideaForm" class="modal-form">
        <label class="field-label">Working title<input class="text-input" name="title" required maxlength="130" value="${esc(i.title||'')}" placeholder="Write the viewer's question as a video idea"></label>
        <label class="field-label">Content pillar<select class="select-input" name="pillar"><option ${i.pillar==='Technology'?'selected':''}>Technology</option><option ${i.pillar==='Cybersecurity'?'selected':''}>Cybersecurity</option><option ${i.pillar==='Programming'?'selected':''}>Programming</option><option ${i.pillar==='Digital skills'?'selected':''}>Digital skills</option><option ${i.pillar==='Other'?'selected':''}>Other</option></select></label>
        <label class="field-label">Viewer problem<input class="text-input" name="problem" value="${esc(i.problem||'')}" placeholder="What is the viewer confused about?"></label>
        <label class="field-label">Useful takeaway<textarea class="textarea" name="takeaway" rows="2" placeholder="What will they understand or do?">${esc(i.takeaway||'')}</textarea></label>
        <label class="field-label">Your distinct angle<textarea class="textarea" name="angle" rows="2" placeholder="Your demonstration, test, analogy or original explanation">${esc(i.angle||'')}</textarea></label>
        <label class="field-label">Research sources / URLs<textarea class="textarea" name="sources" rows="2" placeholder="Add sources to verify before publishing">${esc(i.sources||'')}</textarea></label>
        <div class="form-row-four" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
          <label class="field-label">Demand<select name="demand" class="select-input">${[1,2,3,4,5].map(n=>`<option ${Number(i.demand||3)===n?'selected':''}>${n}</option>`).join('')}</select></label>
          <label class="field-label">Audience fit<select name="fit" class="select-input">${[1,2,3,4,5].map(n=>`<option ${Number(i.fit||3)===n?'selected':''}>${n}</option>`).join('')}</select></label>
          <label class="field-label">Fresh angle<select name="unique" class="select-input">${[1,2,3,4,5].map(n=>`<option ${Number(i.unique||3)===n?'selected':''}>${n}</option>`).join('')}</select></label>
          <label class="field-label">Ease<select name="ease" class="select-input">${[1,2,3,4,5].map(n=>`<option ${Number(i.ease||3)===n?'selected':''}>${n}</option>`).join('')}</select></label>
        </div>
        <div class="small-note">Rate each factor from 1 (low) to 5 (high). The score is a sorting aid, not a prediction of views.</div>
        <div class="modal-actions"><button type="button" class="outline-button" id="cancelIdea">Cancel</button><button class="primary-button" type="submit">${idea?'Save changes':'Save idea'}</button></div>
      </form>`,'IDEA VAULT');
    $('#cancelIdea').onclick=closeModal;
    $('#ideaForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget);const rec={...i,id:i.id||uid(),title:f.get('title').trim(),pillar:f.get('pillar'),problem:f.get('problem').trim(),takeaway:f.get('takeaway').trim(),angle:f.get('angle').trim(),sources:f.get('sources').trim(),demand:+f.get('demand'),fit:+f.get('fit'),unique:+f.get('unique'),ease:+f.get('ease'),status:i.status||'idea',created:i.created||Date.now()};if(i.id){data.ideas=data.ideas.map(x=>x.id===i.id?rec:x)}else data.ideas.unshift(rec);save();closeModal();toast(i.id?'Idea updated':'Idea saved to your vault')});
  }
  $('#newIdeaBtn').addEventListener('click',()=>openIdeaForm());
  function startProduction(id){const idea=data.ideas.find(x=>x.id===id);if(!idea)return;if(data.pipeline.some(p=>p.ideaId===id)){toast('This idea is already in your pipeline');return}data.pipeline.unshift({id:uid(),ideaId:id,title:idea.title,stage:'Research',created:Date.now(),targetDate:'',notes:''});idea.status='inproduction';save();toast('Added to your production pipeline')}
  function renderIdeas(){const q=($('#ideaSearch')?.value||'').toLowerCase(),filter=$('#ideaFilter')?.value||'all';let list=data.ideas.filter(i=>(i.title+' '+i.problem+' '+i.pillar).toLowerCase().includes(q));if(filter==='shortlist')list=list.filter(i=>scoreIdea(i)>=75&&i.status==='idea');if(filter==='inproduction')list=list.filter(i=>i.status==='inproduction');if(filter==='published')list=list.filter(i=>i.status==='published');$('#ideaCount').textContent=data.ideas.length;$('#ideasList').innerHTML=list.length?list.map(i=>`<article class="idea-card"><div class="idea-meta"><span class="tag">${esc(i.pillar)}</span><span class="tag">${i.status==='inproduction'?'In production':i.status==='published'?'Published':'Idea'}</span>${i.seeded?'<span class="tag">Starter idea</span>':''}</div><h3>${esc(i.title)}</h3><p class="idea-desc">${esc(i.problem||'Add the viewer problem this video solves.')}</p><p class="idea-desc"><strong style="color:#c6d2e6">Your angle:</strong> ${esc(i.angle||'Not defined yet')}</p><div class="score-row"><div><div class="eyebrow">PRIORITY SCORE</div><div class="score">${scoreIdea(i)}<span style="font:500 9px DM Sans;color:#8290a5"> / 100</span></div></div><div class="idea-actions"><button class="mini-button" data-edit-idea="${i.id}">Edit</button><button class="mini-button" data-start-idea="${i.id}">${i.status==='inproduction'?'In pipeline':'Start'}</button><button class="mini-button danger" data-delete-idea="${i.id}">×</button></div></div></article>`).join(''):'<div class="empty-state"><div class="empty-symbol">✦</div><strong>No ideas match this view.</strong><p>Capture a topic, then test whether it solves a real viewer problem.</p></div>';
    $$('[data-edit-idea]').forEach(b=>b.onclick=()=>openIdeaForm(data.ideas.find(i=>i.id===b.dataset.editIdea)));
    $$('[data-start-idea]').forEach(b=>b.onclick=()=>startProduction(b.dataset.startIdea));
    $$('[data-delete-idea]').forEach(b=>b.onclick=()=>{if(confirm('Delete this idea?')){data.ideas=data.ideas.filter(i=>i.id!==b.dataset.deleteIdea);save();toast('Idea deleted')}});
  }
  $('#ideaSearch').addEventListener('input',renderIdeas);$('#ideaFilter').addEventListener('change',renderIdeas);

  // Research Lab: public video metadata uses the secure same-origin backend.
  $('#ytSearchForm').addEventListener('submit',async e=>{e.preventDefault();const q=$('#ytQuery').value.trim();if(!q)return;data.lastResearchQuery=q;const box=$('#researchResults');box.innerHTML='<div class="empty-state compact"><strong>Searching public YouTube videos…</strong><p>Connecting to the CreatorDesk server.</p></div>';try{const r=await fetch('/api/youtube-search',{method:'POST',headers:{'Content-Type':'application/json','x-app-password':sessionStorage.getItem('creatordesk_app_password_session')||''},body:JSON.stringify({query:q,order:$('#ytOrder').value,maxResults:Number($('#ytMax').value||10)})});const j=await r.json();if(!r.ok)throw new Error(j.error||'Video search is not configured on this server.');renderYouTubeResults(j.items||[])}catch(err){const url='https://www.youtube.com/results?search_query='+encodeURIComponent(q);box.innerHTML=`<div class="empty-state compact"><div class="empty-symbol">↗</div><strong>Metadata search is unavailable.</strong><p>${esc(err.message)} You can still open YouTube search and research manually.</p><a class="resource-link" href="${url}" target="_blank" rel="noopener">Open YouTube search ↗</a></div>`}});
  function renderYouTubeResults(items){const box=$('#researchResults');if(!items.length){box.innerHTML='<div class="empty-state compact"><strong>No matching videos found.</strong><p>Try a broader phrase or a different search angle.</p></div>';return;}box.innerHTML=items.map(v=>`<article class="video-result"><img class="video-thumb" src="${esc(v.thumbnail||'')}" alt="" loading="lazy"><div><h4>${esc(v.title)}</h4><div class="video-meta">${esc(v.channelTitle)} · ${v.publishedAt?dateLabel(new Date(v.publishedAt),{month:'short',day:'numeric',year:'numeric'}):'Date unavailable'}<br>${v.viewCount!==undefined?fmtNum(v.viewCount)+' views · ':''}${esc(v.duration||'Duration unavailable')}</div><div class="video-actions"><button class="mini-button" data-watch-video="${esc(v.videoId)}">Watch</button><button class="mini-button" data-analyse-video="${esc(v.videoId)}">Analyse with AI</button></div></div></article>`).join('');$$('[data-watch-video]').forEach(b=>b.onclick=()=>watchVideo(b.dataset.watchVideo));$$('[data-analyse-video]').forEach(b=>b.onclick=()=>{window.dispatchEvent(new CustomEvent('creatordesk:analyse-video',{detail:{url:'https://www.youtube.com/watch?v='+b.dataset.analyseVideo}}));showPage('ai')})}
  function watchVideo(id){openModal('Watch a research example',`<div style="position:relative;padding-top:56.25%;background:#080b11;border-radius:12px;overflow:hidden"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=0&rel=0" title="YouTube video player" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div><p class="muted small" style="margin:12px 0 0">Watch to understand the subject and audience questions. Do not copy the script, edit, structure or distinctive creative work.</p><div class="modal-actions"><a class="outline-button" href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}" target="_blank" rel="noopener">Open on YouTube ↗</a><button class="primary-button" id="closeWatch">Done</button></div>`,'RESEARCH PLAYER');$('#closeWatch').onclick=closeModal}
  $('#openTrends').onclick=()=>window.open('https://studio.youtube.com/','_blank','noopener');
  $('#saveResearchNotes').onclick=()=>{data.researchNotes=$('#researchNotes').value;save();toast('Research notes saved')};

  // Script assistant prompt builder.
  let currentBriefPrompt='';
  $('#briefForm').addEventListener('submit',e=>{e.preventDefault();const title=$('#briefTitle').value.trim(),aud=$('#briefAudience').value.trim(),problem=$('#briefProblem').value.trim(),take=$('#briefTakeaway').value.trim(),angle=$('#briefAngle').value.trim(),sources=$('#briefSources').value.trim();currentBriefPrompt=`Act as an experienced educational YouTube script editor. Help me create an ORIGINAL, useful, beginner-friendly faceless video script.\n\nCHANNEL: ${data.settings.channelName||'Tech Explained'}\nCHANNEL FOCUS: ${data.settings.focus}\nWORKING TITLE: ${title}\nTARGET VIEWER: ${aud||'A curious beginner'}\nVIEWER PROBLEM: ${problem||'Identify and clarify this before writing.'}\nLEARNING TAKEAWAY: ${take||'Propose one measurable takeaway.'}\nMY ORIGINAL CONTRIBUTION: ${angle||'Ask me for a demonstration or viewpoint; do not invent personal experience.'}\nSOURCES TO VERIFY: ${sources||'Suggest authoritative primary sources and clearly label claims that need checking.'}\n\nREQUIREMENTS:\n1. Begin with a concise hook that immediately delivers on the title's promise.\n2. Use a clear narrative structure with examples, demonstrations and smooth transitions.\n3. Explain technical terms in plain English without dumbing down important details.\n4. Do not copy or closely imitate existing videos, scripts or creators.\n5. Do not invent facts, statistics, quotations or personal experiences. Mark uncertain claims for verification.\n6. Include on-screen visual suggestions that I can create myself with phone screen recordings, diagrams or properly licensed assets.\n7. Avoid filler, generic intros, repetitive phrasing and artificial suspense.\n8. End with a helpful takeaway and a natural call to action.\n\nDELIVER: a detailed script, a scene-by-scene visual plan, fact-check list, source list, three accurate title options and two honest thumbnail concepts. Keep it achievable for a one-person creator using a smartphone and free tools.`;$('#briefPromptPreview').textContent=currentBriefPrompt;$('#copyBriefPrompt').disabled=false;$('#askGeminiBrief').disabled=false;toast('Your script brief is ready for Gemini')});
  $('#copyBriefPrompt').onclick=()=>copyText(currentBriefPrompt,'Brief copied');$('#askGeminiBrief').onclick=()=>window.dispatchEvent(new CustomEvent('creatordesk:ask-ai',{detail:{prompt:currentBriefPrompt}}));
  function copyText(text,msg){if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(()=>toast(msg)).catch(()=>fallbackCopy(text,msg))}else fallbackCopy(text,msg)}
  function fallbackCopy(text,msg){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast(msg)}catch(e){toast('Copy is unavailable in this browser')}ta.remove()}
  function coachPrompt(kind){const base=`I am building a faceless educational YouTube channel called ${data.settings.channelName||'Tech Explained'}, focused on ${data.settings.focus}. I am a beginner creator with zero starting budget, using a smartphone and free tools. I want original, accurate, useful videos rather than mass-produced AI content. `;const prompts={research:base+'Find three useful video opportunities. Explain the viewer problem, how to validate demand, gaps in existing explanations, an original angle and reliable sources. Do not invent trend data.',script:base+'Help me improve a video hook. Ask for the title and core promise if missing. Give five original, clear and honest openings.',review:base+'Review my channel strategy. Identify weak assumptions, workflow bottlenecks and one or two high-impact tests. Do not promise views or revenue.'};window.dispatchEvent(new CustomEvent('creatordesk:ask-ai',{detail:{prompt:prompts[kind]||base}}))}
  $$('[data-coach]').forEach(b=>b.onclick=()=>coachPrompt(b.dataset.coach));

  // Production pipeline.
  function renderPipeline(){const board=$('#pipelineBoard');board.innerHTML=stages.map(stage=>{const items=data.pipeline.filter(p=>p.stage===stage);return `<div class="pipeline-column"><div class="column-head"><strong>${stage.toUpperCase()}</strong><span>${items.length}</span></div>${items.map(p=>`<div class="pipeline-card"><strong>${esc(p.title)}</strong><small>Added ${dateLabel(new Date(p.created),{month:'short',day:'numeric'})}</small><select data-stage="${p.id}" aria-label="Move ${esc(p.title)} to stage">${stages.map(s=>`<option ${s===p.stage?'selected':''}>${s}</option>`).join('')}</select><button class="text-button" style="margin-top:8px" data-remove-pipeline="${p.id}">Remove</button></div>`).join('')||'<div class="small-note">Nothing here yet.</div>'}</div>`}).join('');$$('[data-stage]').forEach(s=>s.onchange=()=>{const p=data.pipeline.find(x=>x.id===s.dataset.stage);if(p){p.stage=s.value;if(s.value==='Published'){const idea=data.ideas.find(x=>x.id===p.ideaId);if(idea)idea.status='published';p.publishedAt=Date.now()}save();}});$$('[data-remove-pipeline]').forEach(b=>b.onclick=()=>{if(confirm('Remove this project from the pipeline? The idea remains in your vault.')){data.pipeline=data.pipeline.filter(p=>p.id!==b.dataset.removePipeline);save()}})}

  // Calendar and best-effort browser reminders.
  function nextDay(day,from=new Date()){const d=new Date(from.getFullYear(),from.getMonth(),from.getDate());let diff=(Number(day)-d.getDay()+7)%7;if(diff===0)diff=7;d.setDate(d.getDate()+diff);return d}
  function nextFourWeeks(){const out=[],start=new Date();const uploadDay=Number(data.settings.uploadDay??5);let d=nextDay(uploadDay,start);for(let i=0;i<4;i++){const dt=new Date(d);const [hh,mm]=(data.settings.uploadTime||'15:00').split(':').map(Number);dt.setHours(hh||15,mm||0,0,0);out.push({date:dt,type:'Long-form upload',detail:'Publish only after the quality review'});if(data.settings.shortsPlan==='1'||data.settings.shortsPlan==='2'){const sd=new Date(dt);sd.setDate(sd.getDate()+((6-sd.getDay()+7)%7||7));sd.setHours(12,0,0,0);out.push({date:sd,type:'Short-form video',detail:'A useful cut-down or related standalone tip'});if(data.settings.shortsPlan==='2'){const su=new Date(sd);su.setDate(su.getDate()+1);out.push({date:su,type:'Short-form video',detail:'Second short, only if it adds distinct value'});}}d.setDate(d.getDate()+7)}return out.sort((a,b)=>a.date-b.date)}
  function renderCalendar(){const items=nextFourWeeks();$('#calendarList').innerHTML=items.map(x=>`<div class="calendar-item"><div class="calendar-date"><strong>${x.date.getDate()}</strong><small>${dateLabel(x.date,{month:'short'}).toUpperCase()}</small></div><div class="calendar-info"><strong>${x.type}</strong><small>${dateLabel(x.date,{weekday:'long',month:'short',day:'numeric'})} · ${x.date.toLocaleTimeString('en-NG',{hour:'2-digit',minute:'2-digit'})} · ${x.detail}</small></div><span class="tag">Planned</span></div>`).join('');renderReminderStatus()}
  function renderWeek(){const now=new Date(),mon=new Date(now);mon.setDate(now.getDate()-((now.getDay()+6)%7));const slots={0:'Rest / review',1:'Research & topic selection',2:'Script and fact-check',3:'Record narration',4:'Edit and thumbnail',5:'Publish long video',6:'Short / audience replies'};$('#weekGrid').innerHTML=Array.from({length:7},(_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);const key=d.getDay();let task=slots[key];if(key===Number(data.settings.uploadDay))task='Publish long video';if((data.settings.shortsPlan==='1'||data.settings.shortsPlan==='2')&&key===6)task='Publish a useful Short';if(data.settings.shortsPlan==='2'&&key===0)task='Publish second Short';return `<div class="week-day ${d.toDateString()===now.toDateString()?'today':''}"><div class="day-name">${dayNames[key].slice(0,3).toUpperCase()}</div><div class="day-date">${d.getDate()}</div><div class="day-task"><span class="day-dot"></span>${task}</div></div>`}).join('')}
  function renderOverview(){const production=data.pipeline.filter(p=>p.stage!=='Published').length,published=data.pipeline.filter(p=>p.stage==='Published').length;$('#statIdeas').textContent=data.ideas.length;$('#statProduction').textContent=production;$('#statPublished').textContent=published;const last=data.metrics[data.metrics.length-1];$('#statSubs').textContent=last?fmtNum(last.subs):'—';renderWeek();const next=data.pipeline.filter(p=>p.stage!=='Published').slice(0,4);$('#nextActions').innerHTML=next.length?next.map(p=>`<div class="action-row"><span class="action-dot"></span><div><strong>${esc(p.title)}</strong><small>Next stage: ${stages[Math.min(stages.indexOf(p.stage)+1,stages.length-1)]}</small></div><button data-open-pipeline="1">Open →</button></div>`).join(''):'<div class="empty-state compact"><strong>Your production board is clear.</strong><p>Move one idea into Research to begin your first video.</p><button class="text-button" data-goto="ideas">Open idea vault ↗</button></div>';$$('[data-open-pipeline]').forEach(b=>b.onclick=()=>showPage('pipeline'));$$('[data-goto="ideas"]').forEach(b=>b.onclick=()=>showPage('ideas'));}
  $('#calendarSettingsBtn').onclick=()=>showPage('settings');

  // Settings.
  function renderSettings(){const s=data.settings;$('#channelName').value=s.channelName||'';$('#channelFocus').value=s.focus||'Technology education';$('#uploadDay').value=String(s.uploadDay??5);$('#uploadTime').value=s.uploadTime||'15:00';$('#shortsPlan').value=s.shortsPlan||'1';const apiInput=$('#apiServerUrl');if(apiInput)apiInput.value=localStorage.getItem('creatordesk_api_base')||'';renderReminderStatus()}
  $('#settingsForm').addEventListener('submit',e=>{e.preventDefault();data.settings={channelName:$('#channelName').value.trim(),focus:$('#channelFocus').value,uploadDay:Number($('#uploadDay').value),uploadTime:$('#uploadTime').value||'15:00',shortsPlan:$('#shortsPlan').value};save();renderCalendar();toast('Channel settings saved')});
  $('#saveApiServerUrl').addEventListener('click',()=>{const raw=$('#apiServerUrl').value.trim();if(!raw){localStorage.removeItem('creatordesk_api_base');window.dispatchEvent(new Event('creatordesk:api-server-changed'));toast('AI server address cleared. Browser mode will use this website server.');return}try{const u=new URL(raw);const local=['localhost','127.0.0.1'].includes(u.hostname);if(!['https:','http:'].includes(u.protocol)||(!local&&u.protocol!=='https:'))throw new Error('Use an HTTPS server address.');localStorage.setItem('creatordesk_api_base',u.origin);$('#apiServerUrl').value=u.origin;window.dispatchEvent(new Event('creatordesk:api-server-changed'));toast('AI server address saved on this device.')}catch(err){toast(err.message==='Use an HTTPS server address.'?err.message:'Enter a valid server URL, including https://.')}});
  $('#exportData').onclick=()=>{const blob=new Blob([JSON.stringify({...data,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});downloadBlob(blob,'creatordesk-backup-'+new Date().toISOString().slice(0,10)+'.json');toast('Backup downloaded')};
  $('#importData').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{const obj=JSON.parse(await file.text());if(!obj.settings||!Array.isArray(obj.ideas)||!Array.isArray(obj.pipeline))throw new Error('This does not look like a CreatorDesk backup');if(!confirm('Replace your current workspace with this backup?'))return;cancelAllScheduled();data={...defaults(),...obj,reminders:Array.isArray(obj.reminders)?obj.reminders:[],timer:obj.timer||null};save();rescheduleAllScheduled();toast('Backup restored')}catch(err){toast(err.message)}e.target.value=''});
  $('#clearData').onclick=()=>{if(confirm('Permanently clear all CreatorDesk data stored in this browser? Download a backup first if needed.')){cancelAllScheduled();if(timerTicker)clearInterval(timerTicker);timerTicker=null;localStorage.removeItem(STORAGE_KEY);data=defaults();save();renderSettings();toast('Local workspace cleared')}};
  function downloadBlob(blob,name){const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}

  // Performance log.
  function renderAnalytics(){const last=data.metrics[data.metrics.length-1];$('#latestViews').textContent=last?fmtNum(last.views):'—';$('#latestCTR').textContent=last?(Number(last.ctr).toFixed(1)+'%'):'—';$('#latestAVD').textContent=last?(last.avd||'—'):'—';$('#latestSubs').textContent=last?fmtNum(last.subs):'—';$('#metricsTable').innerHTML=data.metrics.length?`<table><thead><tr><th>VIDEO</th><th>VIEWS</th><th>CTR</th><th>AVG VIEW</th><th>SUBS</th><th>DATE</th><th></th></tr></thead><tbody>${data.metrics.slice().reverse().map(m=>`<tr><td>${esc(m.title)}</td><td>${fmtNum(m.views)}</td><td>${Number(m.ctr).toFixed(1)}%</td><td>${esc(m.avd)}</td><td>${fmtNum(m.subs)}</td><td>${dateLabel(new Date(m.date),{month:'short',day:'numeric',year:'2-digit'})}</td><td><button class="mini-button danger" data-del-metric="${m.id}">×</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty-state compact"><strong>No performance snapshots yet.</strong><p>After publishing, add figures from YouTube Studio. Compare your videos with your own previous uploads.</p></div>';$$('[data-del-metric]').forEach(b=>b.onclick=()=>{data.metrics=data.metrics.filter(m=>m.id!==b.dataset.delMetric);save()});$('#metricInsight').textContent=makeInsight()}
  function makeInsight(){if(data.metrics.length<2)return 'Log at least two video snapshots so you can compare patterns. Compare videos of the same format and consider topic, audience source and sample size.';const a=data.metrics[data.metrics.length-1],b=data.metrics[data.metrics.length-2];const notes=[];if(Number(a.ctr)<Number(b.ctr))notes.push('Your latest impressions CTR is lower than the previous snapshot. Review whether the title and thumbnail make the value clear, and whether the promise matches the audience seeing it.');else notes.push('Your latest impressions CTR is higher than the previous snapshot. Study what the title and thumbnail communicated clearly, without assuming the same packaging fits every topic.');if(Number(a.views)>Number(b.views))notes.push('Views increased. Check traffic sources before concluding why; topic, timing and distribution may differ.');if(a.avd&&b.avd&&a.avd!==b.avd)notes.push('Average view duration changed. Inspect the retention graph to identify where viewers left or stayed, then improve one section.');return notes.join(' ')}
  function openMetricForm(){openModal('Log a performance snapshot',`<form id="metricForm" class="modal-form"><label class="field-label">Video title<input name="title" class="text-input" required placeholder="Video title"></label><label class="field-label">Views<input name="views" class="text-input" type="number" min="0" required placeholder="e.g. 430"></label><label class="field-label">Impressions click-through rate (%)<input name="ctr" class="text-input" type="number" min="0" max="100" step="0.1" required placeholder="e.g. 4.8"></label><label class="field-label">Average view duration<input name="avd" class="text-input" placeholder="e.g. 3:42"></label><label class="field-label">Current channel subscribers<input name="subs" class="text-input" type="number" min="0" placeholder="e.g. 85"></label><div class="small-note">Enter figures from the same reporting window in YouTube Studio. CTR varies by audience and traffic source; do not treat one universal number as a pass/fail threshold.</div><div class="modal-actions"><button type="button" class="outline-button" id="cancelMetric">Cancel</button><button type="submit" class="primary-button">Save snapshot</button></div></form>`,'PERFORMANCE');$('#cancelMetric').onclick=closeModal;$('#metricForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);data.metrics.push({id:uid(),title:f.get('title').trim(),views:+f.get('views'),ctr:+f.get('ctr'),avd:f.get('avd').trim(),subs:+f.get('subs')||0,date:Date.now()});save();closeModal();toast('Performance snapshot saved')}}
  $('#addMetricBtn').onclick=openMetricForm;

  window.addEventListener('creatordesk:save-research',e=>{const report=String(e.detail?.text||'').trim();if(!report)return;data.researchNotes=(data.researchNotes?data.researchNotes+'\n\n':'')+'[CreatorDesk AI video report · '+new Date().toLocaleString('en-NG')+']\n'+report;save();toast('Video report saved to research notes')});

  // Publish-quality gate.
  const guardrailItems=[['The video answers a clearly identified viewer question.','The topic is for a defined audience, not just a keyword.'],['It contains my own explanation, demonstration or analysis.','A viewer can tell what I personally contributed.'],['Important claims have been checked against reliable sources.','Dates, technical claims, cybersecurity advice and statistics are verified.'],['I own or have permission to use every visual and audio asset.','Keep licence details and original source records.'],['The title and thumbnail accurately describe the actual video.','Curiosity is fine; misleading promises are not.'],['The opening delivers value quickly.','Remove long generic intros and unnecessary filler.'],['The final video is materially distinct, not mass-produced filler.','Templates can organise work, but each video must add substantial value.'],['Required synthetic-content disclosures and privacy safeguards are handled.','Disclose realistic altered or synthetic content when YouTube requires it; protect personal information.']];
  function renderGuardrails(){const checked=new Set(data.guardrails||[]);$('#guardrailChecks').innerHTML=guardrailItems.map((x,i)=>`<label class="guardrail-item"><input type="checkbox" data-check="${i}" ${checked.has(i)?'checked':''}><div><strong>${esc(x[0])}</strong><p>${esc(x[1])}</p></div></label>`).join('');$$('[data-check]').forEach(c=>c.onchange=()=>{const s=new Set(data.guardrails||[]);if(c.checked)s.add(+c.dataset.check);else s.delete(+c.dataset.check);data.guardrails=[...s];save()});$('#guardrailScore').textContent=checked.size+'/'+guardrailItems.length+' passed'}
  $('#resetChecks').onclick=()=>{data.guardrails=[];save();toast('Release checks reset')};

  // Timer and reminders. Android builds use the native AlarmManager bridge so alerts can
  // arrive while the app is closed. Browser mode is explicitly best-effort.
  const nativeReminders = () => Boolean(window.NativeReminders && typeof window.NativeReminders.scheduleReminder === 'function');
  const notificationState = () => nativeReminders() ? 'native' : (!('Notification' in window) ? 'not-supported' : Notification.permission);
  const repeatMs = value => value === 'daily' ? 24*60*60*1000 : value === 'weekly' ? 7*24*60*60*1000 : 0;
  const reminderTimeouts = new Map();
  let timerTicker = null;
  function cancelScheduled(id){
    try { if(nativeReminders()) window.NativeReminders.cancelReminder(String(id)); } catch(e) {}
    const old=reminderTimeouts.get(String(id));if(old){clearTimeout(old);reminderTimeouts.delete(String(id));}
  }
  function scheduleNativeOrBrowser(id,title,body,when,interval=0){
    cancelScheduled(id);
    if(nativeReminders()){
      try { window.NativeReminders.scheduleReminder(String(id),String(title),String(body||''),Number(when),Number(interval||0)); return 'native'; } catch(e) { return 'failed'; }
    }
    // Browser notifications are only a foreground fallback. They are not reliable after
    // Chrome is closed or Android suspends the browser.
    if('Notification' in window && Notification.permission==='granted'){
      // Custom reminders are polled by browserReminderCheck so they can also be
      // advanced for daily/weekly recurrence without double-firing setTimeout.
      if(!String(id).startsWith('rem_')){
        const delay=Math.max(0,Number(when)-Date.now());
        if(delay<=2147480000){
          const handle=setTimeout(()=>{reminderTimeouts.delete(String(id));try{new Notification(title,{body:body||'Your reminder is due.',icon:'icon.svg',tag:String(id)})}catch(e){}},delay);
          reminderTimeouts.set(String(id),handle);
        }
      }
      return 'browser';
    }
    return 'permission-needed';
  }
  function rescheduleAllScheduled(){
    if(data.timer&&data.timer.state==='running')scheduleNativeOrBrowser(data.timer.id,'CreatorDesk timer finished',`${data.timer.title} is complete. Take a short break or review your work.`,data.timer.endAt,0);
    (data.reminders||[]).forEach(r=>scheduleNativeOrBrowser(r.id,'CreatorDesk: '+r.title,r.body||'Your scheduled task is due.',r.at,repeatMs(r.repeat)));
  }
  function cancelAllScheduled(){
    if(data.timer)cancelScheduled(data.timer.id);
    (data.reminders||[]).forEach(r=>cancelScheduled(r.id));
  }
  function notificationLabel(){
    if(nativeReminders())return 'Android app notifications available';
    if(!('Notification' in window))return 'Notifications not supported in this browser';
    if(Notification.permission==='granted')return 'Browser notifications enabled (app must remain active)';
    if(Notification.permission==='denied')return 'Notifications blocked in browser settings';
    return 'Notifications not enabled';
  }
  function renderReminderStatus(){
    const state=notificationState(),label=notificationLabel();
    const html=`<span class="status-dot ${state==='native'||state==='granted'?'':'warn'}"></span> ${label}`;
    if($('#reminderStatus'))$('#reminderStatus').innerHTML=html;
    if($('#calendarReminderStatus'))$('#calendarReminderStatus').innerHTML=html;
    if($('#settingsReminderStatus'))$('#settingsReminderStatus').innerHTML=html;
    if($('#notificationModeLabel'))$('#notificationModeLabel').textContent=nativeReminders()?'ANDROID NOTIFICATIONS':state==='granted'?'BROWSER NOTIFICATIONS':'NOTIFICATIONS NOT ENABLED';
    if($('#timerNotificationNote'))$('#timerNotificationNote').textContent=nativeReminders()?'Android schedules the timer alert through the system, even when CreatorDesk is closed.':'Browser alerts require notification permission and may not fire when the browser is closed.';
    if($('#nativeReminderNote'))$('#nativeReminderNote').classList.toggle('native-ready',nativeReminders());
  }
  async function enableNotifications(){
    if(nativeReminders()){
      try{window.NativeReminders.requestNotificationPermission();toast('Android notification permission requested. Check the system prompt.')}catch(e){toast('Could not request Android notification permission')}
      renderReminderStatus();return;
    }
    if(!('Notification'in window)){toast('This browser does not support notifications. Use the Android app build for native alerts.');return}
    try{const permission=await Notification.requestPermission();data.remindersEnabled=permission==='granted';if(permission==='granted')rescheduleAllScheduled();save();renderReminderStatus();toast(permission==='granted'?'Browser notifications enabled':'Notification permission was not granted')}catch(e){toast('Could not request notification permission')}
  }
  $('#notifyButton').onclick=enableNotifications;$('#enableReminderPage').onclick=enableNotifications;$('#enableCalendarReminder').onclick=enableNotifications;$('#enableReminderSettings').onclick=enableNotifications;
  $('#timerShortcut').onclick=()=>showPage('tools');
  function localDateTimeValue(date){const d=new Date(date.getTime()-date.getTimezoneOffset()*60000);return d.toISOString().slice(0,16)}
  function nextReminderTime(reminder){let at=Number(reminder.at)||0,step=repeatMs(reminder.repeat);if(step){while(at<=Date.now())at+=step;}return at;}
  function normalizeReminders(){
    let changed=false;const keep=[];const now=Date.now();
    (data.reminders||[]).forEach(r=>{
      const step=repeatMs(r.repeat);
      // Native Android alarms persist independently of the WebView. Do not replace a
      // due alarm on app resume: Android may still be waiting to deliver its inexact alarm.
      if(nativeReminders()){keep.push(r);return;}
      if(!step&&r.at<now-24*60*60*1000){cancelScheduled(r.id);changed=true;return;}
      const next=nextReminderTime(r);if(next!==r.at){r.at=next;changed=true;scheduleNativeOrBrowser(r.id,'CreatorDesk: '+r.title,r.body||'Your scheduled task is due.',r.at,step);}
      keep.push(r);
    });
    if(changed){data.reminders=keep;localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}
  }
  function pruneDeliveredNativeReminders(){
    if(!nativeReminders()||typeof window.NativeReminders.consumeDeliveredReminderIds!=='function')return;
    try{
      const delivered=JSON.parse(window.NativeReminders.consumeDeliveredReminderIds()||'[]');
      if(Array.isArray(delivered)&&delivered.length){const ids=new Set(delivered.map(String));data.reminders=(data.reminders||[]).filter(r=>!ids.has(String(r.id)));localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}
    }catch(e){}
  }
  function formatRemaining(ms){const total=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(total/3600),m=Math.floor((total%3600)/60),sec=total%60;return h?`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`}
  function renderTimer(){
    const t=data.timer;let remaining=0;
    if(t){remaining=t.state==='running'?Math.max(0,t.endAt-Date.now()):Math.max(0,t.remainingMs||0);if(t.state==='running'&&remaining<=0){t.state='completed';t.remainingMs=0;toast('Focus timer completed');localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}}
    const display=$('#timerDisplay');if(display)display.textContent=t?formatRemaining(remaining):formatRemaining((Number($('#timerMinutes')?.value||25)*60+Number($('#timerSeconds')?.value||0))*1000);
    const caption=$('#timerCaption');if(caption)caption.textContent=!t?'Ready when you are':t.state==='running'?`${t.title} · in progress`:t.state==='paused'?`${t.title} · paused`:t.state==='completed'?`${t.title} · session complete`:'Ready when you are';
    const dot=$('#timerLiveDot');if(dot)dot.classList.toggle('running',Boolean(t&&t.state==='running'));
    if($('#timerStart')){$('#timerStart').textContent=t&&t.state==='paused'?'Resume timer':'Start timer';$('#timerStart').disabled=Boolean(t&&t.state==='running');}
    if($('#timerPause'))$('#timerPause').disabled=!(t&&t.state==='running');
    if($('#timerReset'))$('#timerReset').disabled=!t;
  }
  function renderReminders(){
    const list=$('#customRemindersList');if(!list)return;
    const items=(data.reminders||[]).slice().sort((a,b)=>a.at-b.at);
    $('#remindersSummary').textContent=items.length?`${items.length} scheduled`:'No reminders scheduled';
    $('#reminderCount').textContent=String(items.length);
    if(!items.length){list.innerHTML='<div class="empty-state compact"><strong>No reminders yet.</strong><p>Create a reminder above and it will appear here.</p></div>';return;}
    list.innerHTML=items.map(r=>{const step=repeatMs(r.repeat);const shownAt=step?nextReminderTime(r):r.at;const date=new Date(shownAt);const repeat=r.repeat==='daily'?'Repeats daily':r.repeat==='weekly'?'Repeats weekly':'One time';const overdue=!step&&r.at<Date.now()?' · Past due':'';return `<article class="custom-reminder-row"><div class="reminder-date-tile"><strong>${esc(date.toLocaleDateString('en-NG',{day:'2-digit'}))}</strong><small>${esc(date.toLocaleDateString('en-NG',{month:'short'}))}</small></div><div class="custom-reminder-content"><strong>${esc(r.title)}</strong><p>${esc(r.body||'No extra details')}</p><small>${esc(date.toLocaleString('en-NG',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))} · ${repeat}${overdue}</small></div><button class="mini-button danger" type="button" data-delete-reminder="${esc(r.id)}" aria-label="Delete reminder">×</button></article>`}).join('');
    $$('[data-delete-reminder]').forEach(b=>b.onclick=()=>{const id=b.dataset.deleteReminder;cancelScheduled(id);data.reminders=data.reminders.filter(r=>r.id!==id);save();toast('Reminder deleted')});
  }
  function renderTimerAndReminders(){
    normalizeReminders();renderReminderStatus();renderTimer();renderReminders();
    if($('#reminderDateTime')&&!$('#reminderDateTime').value)$('#reminderDateTime').value=localDateTimeValue(new Date(Date.now()+60*60*1000));
    if(nativeReminders()&&$('#timerNotificationNote'))$('#timerNotificationNote').textContent='Native Android alerts are scheduled through the operating system. They can arrive when the app is closed.';
  }
  function startTimer(){
    const current=data.timer;
    if(current&&current.state==='running')return;
    if(current&&current.state==='paused'){
      current.state='running';current.startedAt=Date.now();current.endAt=Date.now()+Math.max(0,current.remainingMs||0);
    }else{
      const minutes=Math.max(0,Math.min(1440,Number($('#timerMinutes').value)||0));const seconds=Math.max(0,Math.min(59,Number($('#timerSeconds').value)||0));const duration=(minutes*60+seconds)*1000;
      if(duration<1000){toast('Set a timer of at least one second.');return;}
      const title=$('#timerLabel').value.trim()||'Creator focus session';const id='timer_'+uid();data.timer={id,title,durationMs:duration,remainingMs:duration,startedAt:Date.now(),endAt:Date.now()+duration,state:'running'};
    }
    const t=data.timer;scheduleNativeOrBrowser(t.id,'CreatorDesk timer finished',`${t.title} is complete. Take a short break or review your work.`,t.endAt,0);save();renderTimer();
    if(timerTicker)clearInterval(timerTicker);timerTicker=setInterval(()=>{renderTimer();if(data.timer&&data.timer.state==='completed'){clearInterval(timerTicker);timerTicker=null;}},250);
    toast('Focus timer started');
  }
  $('#timerStart').onclick=startTimer;
  $('#timerPause').onclick=()=>{const t=data.timer;if(!t||t.state!=='running')return;t.remainingMs=Math.max(0,t.endAt-Date.now());t.state='paused';cancelScheduled(t.id);save();renderTimer();toast('Timer paused')};
  $('#timerReset').onclick=()=>{if(data.timer)cancelScheduled(data.timer.id);data.timer=null;if(timerTicker)clearInterval(timerTicker);timerTicker=null;save();renderTimer();toast('Timer reset')};
  $$('[data-timer-preset]').forEach(b=>b.onclick=()=>{const seconds=Number(b.dataset.timerPreset)||0;$('#timerMinutes').value=Math.floor(seconds/60);$('#timerSeconds').value=seconds%60;$$('[data-timer-preset]').forEach(x=>x.classList.toggle('active',x===b));if(!data.timer)renderTimer()});
  $('#timerMinutes').addEventListener('input',()=>{if(!data.timer)renderTimer()});$('#timerSeconds').addEventListener('input',()=>{if(!data.timer)renderTimer()});
  $('#reminderForm').addEventListener('submit',e=>{
    e.preventDefault();const title=$('#reminderTitle').value.trim();const body=$('#reminderBody').value.trim();const at=new Date($('#reminderDateTime').value).getTime();const repeat=$('#reminderRepeat').value;
    if(!title){toast('Enter a reminder title.');return;}if(!Number.isFinite(at)||at<=Date.now()){toast('Choose a date and time in the future.');return;}
    const reminder={id:'rem_'+uid(),title,body,at,repeat};data.reminders.push(reminder);const scheduled=scheduleNativeOrBrowser(reminder.id,'CreatorDesk: '+title,body||'Your scheduled task is due.',at,repeatMs(repeat));save();e.currentTarget.reset();$('#reminderDateTime').value=localDateTimeValue(new Date(Date.now()+60*60*1000));$('#reminderRepeat').value='none';renderReminderStatus();toast(scheduled==='native'?'Reminder saved to Android notifications':scheduled==='permission-needed'?'Reminder saved. Enable notifications to receive an alert.':'Reminder saved');
  });
  function browserReminderCheck(){
    if(nativeReminders()||!('Notification'in window)||Notification.permission!=='granted')return;
    const now=Date.now();let changed=false;const keep=[];
    (data.reminders||[]).forEach(r=>{if(r.at<=now){try{new Notification('CreatorDesk: '+r.title,{body:r.body||'Your scheduled task is due.',icon:'icon.svg',tag:r.id})}catch(e){};const step=repeatMs(r.repeat);if(step){do{r.at+=step}while(r.at<=now);changed=true;scheduleNativeOrBrowser(r.id,'CreatorDesk: '+r.title,r.body||'Your scheduled task is due.',r.at,step);keep.push(r)}else{cancelScheduled(r.id);changed=true;}}else keep.push(r)});
    if(changed){data.reminders=keep;localStorage.setItem(STORAGE_KEY,JSON.stringify(data));renderReminders();}
  }
  setInterval(browserReminderCheck,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){browserReminderCheck();if(data.timer&&data.timer.state==='running')renderTimer()}});
  function renderReminderStatusOnStart(){renderReminderStatus();}
  // Exportable creator assistant clipboard + optional installation prompt.
  let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;const btn=$('#installPwaBtn');if(btn)btn.hidden=false});window.addEventListener('appinstalled',()=>toast('CreatorDesk installed'));
  document.addEventListener('click',async e=>{const b=e.target.closest('#installPwaBtn');if(!b)return;if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null}else toast('Use your browser menu and choose Add to Home screen')});

  // Boot.
  $('#todayLabel').textContent=dateLabel(new Date(),{weekday:'short',month:'short',day:'numeric'});
  if('serviceWorker'in navigator && /^https?:$/.test(location.protocol) && !nativeReminders()){navigator.serviceWorker.register('./sw.js').catch(()=>{})}
  function renderAll(){renderIdeas();renderOverview();renderPipeline();renderCalendar();renderTimerAndReminders();renderAnalytics();renderGuardrails();$('#ideaCount').textContent=data.ideas.length}
  pruneDeliveredNativeReminders();renderAll();renderReminderStatusOnStart();if(data.timer&&data.timer.state==='running'){timerTicker=setInterval(()=>{renderTimer();if(data.timer&&data.timer.state==='completed'){clearInterval(timerTicker);timerTicker=null;}},250);}
})();
