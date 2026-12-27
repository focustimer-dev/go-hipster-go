// Injected inside the incumbent app closure in the Lab snapshot only.
let labScreen='jukebox';
const labPositions={jukebox:0,crate:0,manual:0};
let labSetupCopySerial=0;
async function labCopySetup(button){
 const serial=++labSetupCopySerial,snapshot=setupPrompt(ai,service);
 const message=doc.getElementById('labSetupStatus'),fallback=doc.getElementById('labSetupFallback'),text=doc.getElementById('labSetupText');
 button.disabled=true;
 try{
  let ok=false;try{ok=await copyText(snapshot)}catch(e){}
  if(serial!==labSetupCopySerial)return;
  if(snapshot!==setupPrompt(ai,service)){message.textContent='Setup changed while copying. Copy the current connection check.';return}
  fallback.hidden=ok;fallback.open=!ok;text.value=ok?'':snapshot;
  message.textContent=ok?'Setup check copied. Paste and send it in '+aiNames[ai]+'.':'Clipboard unavailable. Select and copy the connection check below, then paste and send it in your AI.';
  if(!ok){text.focus();text.select()}else window.HipsterLab?.offerSetupShare?.(ai,snapshot)
 }finally{if(serial===labSetupCopySerial)button.disabled=false}
}
function labSummary(text,limit=130){
 const chars=Array.from(String(text||'').replace(/\s+/g,' ').trim());return chars.length>limit?chars.slice(0,limit-1).join('')+'…':chars.join('');
}
function labRequestSummary(prompt){
 const lines=String(prompt||'').split('\n');
 const command=lines.find(line=>/(?:^|\s)go(?:\s|$)/i.test(line))||'';
 const go=command.match(/(?:^|\s)(go(?:\s.*)?)$/i);
 const details=['Regional exploration','Mood angle','Tempo preference'].map(label=>{
  const line=lines.find(line=>line.startsWith(label+': '));return line?line.slice(label.length+2).replace(/\.$/,''):'';
 }).filter(Boolean);
 return labSummary([go?go[1]:'',...details].filter(Boolean).join(' · '),180);
}
let labSnapshot=null;
function labRefreshState(){labSnapshot=null;return labState()}
function labState(){
 if(labSnapshot)return labSnapshot;
 try{
  let state=JSON.parse(window.HipsterLab?.state?.()||'{}');
  if(!state||typeof state!=='object'||Array.isArray(state))state={};
  if(!['open','share','browser'].includes(state.mode))state.mode='share';
  // Legacy bridge support is read once per snapshot, never per prompt render.
  if(typeof state.activeInspiration!=='string')state.activeInspiration=String(window.HipsterLab?.inspiration?.()||'');
  return labSnapshot=state;
 }catch(e){return labSnapshot={activeInspiration:''}}
}
function labNavigate(next,focus=true){
 if(!['jukebox','crate','manual'].includes(next)||next===labScreen)return;
 labStopGuide();labPositions[labScreen]=window.scrollY;labScreen=next;body.dataset.labScreen=next;
 for(const [id,key] of [['labJukebox','jukebox'],['labCrate','crate'],['labManual','manual']])doc.getElementById(id).hidden=key!==next;
 doc.querySelectorAll('[data-lab-tab]').forEach(b=>{if(b.dataset.labTab===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 renderLabWorkspace();window.scrollTo({top:labPositions[next],behavior:'instant'});window.dispatchEvent(new Event('scroll'));
 if(focus)doc.querySelector(`[data-lab-tab="${next}"]`)?.focus({preventScroll:true});
}
function renderLabHandoff(){
 // The GO key is the only visible copy stamp; the receipt provides the next action.
 const receiptMark=doc.getElementById('receiptCopy');
 if(receiptMark){receiptMark.hidden=true;receiptMark.textContent='';}
 const state=labState(),mode=state.mode||'share',oneTap=state.oneTap!==false;
 if(ai==='other'){
  // Other AI never has a native handoff: restore the manual recovery link
  // when switching away from an already-copied Gemini request.
  const manual=doc.getElementById('manualOpenAi');if(manual)manual.hidden=false;
  const share=doc.getElementById('shareButton');if(share)share.textContent='↗ Share current prompt';
  const guide=doc.getElementById('labGeminiGuide');if(guide)guide.hidden=true;
  const actions=doc.getElementById('labGeminiActions');if(actions)actions.hidden=true;
  const hint=doc.getElementById('goHint');if(hint)hint.textContent='COPY YOUR REQUEST';
  const heading=doc.getElementById('handoffTitle');if(heading)heading.textContent='OPEN YOUR AI MANUALLY';
  const instructions=doc.getElementById('handoffInstruction');if(instructions)instructions.textContent='Open your chosen AI yourself, paste the request and send it. Native handoff is unavailable for an unspecified AI.';
  const open=doc.getElementById('openAi');if(open)open.hidden=true;
  const button=doc.getElementById('goButton');if(button)button.setAttribute('aria-label','GO! Copy request for manual use in your AI');
  return;
 }

 const verb=mode==='share'?'SHARE TO':mode==='browser'?'OPEN WEB':'OPEN APP';
 const hint=doc.getElementById('goHint');if(hint)hint.textContent=oneTap?verb+' '+aiNames[ai].toUpperCase():'COPY YOUR REQUEST';
 const ready=copiedPrompt===goPrompt(ai,service,mood);
 const heading=doc.getElementById('handoffTitle'),instructions=doc.getElementById('handoffInstruction');
 if(heading)heading.textContent='CONTINUE IN '+aiNames[ai].toUpperCase();
 if(instructions)instructions.textContent=oneTap&&mode==='share'?'Review and send the shared request in your AI. If it did not arrive, paste the copied request. Check the playlist result there.':'Paste and send the copied request in your AI. Check the playlist result there.';
 const geminiReady=ai==='gemini'&&service==='youtube'&&ready;
 const guide=doc.getElementById('labGeminiGuide');if(guide)guide.hidden=!geminiReady;
 const actions=doc.getElementById('labGeminiActions');if(actions)actions.hidden=!geminiReady;
 // One-Tap GO already shares the request. The footer's explicit share
 // control is the retry path; do not promote a duplicate full-width CTA.
 const open=doc.getElementById('openAi');
 if(open){
  open.hidden=oneTap&&mode==='share'&&ready;
  if(ready)open.textContent=mode==='share'?'SHARE TO '+aiNames[ai].toUpperCase():'OPEN '+aiNames[ai].toUpperCase();
 }
 // Manual Open belongs to clipboard recovery, not to an already copied request.
 const manualOpen=doc.getElementById('manualOpenAi');
 if(manualOpen)manualOpen.hidden=oneTap&&ready;
 const share=doc.getElementById('shareButton');
 if(share)share.textContent=oneTap&&mode==='share'&&ready?'↗ Share this request again':'↗ Share current prompt';
 const button=doc.getElementById('goButton');if(button)button.setAttribute('aria-label',oneTap?'GO! Copy request and '+(mode==='share'?'share to ':mode==='browser'?'open browser for ':'open ')+aiNames[ai]:'GO! Copy current playlist request');
}
let labLastChaosPrefs='';
function renderLabWorkspace(){
 if(!doc.getElementById('labCrate'))return;
 const chaosPrefs=[ai,service,skipRough?'1':'0'].join('|');
 if(chaosPrefs!==labLastChaosPrefs){
  window.HipsterLab?.setChaosPrefs?.(ai,service,Boolean(skipRough));
  labLastChaosPrefs=chaosPrefs;
 }
 const setupText=doc.getElementById('labSetupText');
 if(setupText?.value&&setupText.value!==setupPrompt(ai,service)){
  setupText.value='';doc.getElementById('labSetupFallback').hidden=true;doc.getElementById('labSetupFallback').open=false;
  doc.getElementById('labSetupStatus').textContent='Setup changed. Copy a fresh connection check for your chosen AI and music service.';
 }
 const state=labState(),reference=labInspiration(),entries=Array.isArray(state.saved)?state.saved.filter(e=>e&&typeof e==='object'&&typeof e.id==='string'&&e.id.length>0&&typeof e.prompt==='string').slice(-10):[];
 const geminiUpdate=ai==='gemini'&&state.updateAvailable===true;
 const dot=doc.getElementById('labUpdateDot');dot.hidden=!geminiUpdate;dot.setAttribute('aria-hidden','true');
 doc.querySelector('[data-lab-tab="manual"]').setAttribute('aria-label',geminiUpdate?'Manual, Gemini skill update available':'Manual');
 const notice=doc.getElementById('labSkillNotice');
 if(notice){notice.hidden=!geminiUpdate;doc.getElementById('labSkillNoticeText').textContent=
  'Gemini Skill update'+(state.updateLatest&&state.updateLatest!=='Not checked'?' · '+state.updateLatest:'')+' available';}
 const updateSection=doc.getElementById('labUpdatesTitle')?.closest('section');
 if(updateSection)updateSection.hidden=ai!=='gemini';
 doc.getElementById('labCrateHeaderSummary').textContent=reference?labInspirationTitle(state.inspirationPreview?.title,reference):'Inspiration and exact requests, saved on this device.';
 doc.getElementById('labCrateReference').textContent=reference?'Reference ready':'No reference yet';
 doc.getElementById('labCrateReferenceHelp').textContent=reference?'Use it in Jukebox, or review the full reference.':'Share a song link to Lab, or add an idea.';
 doc.getElementById('labCrateReview').textContent=reference?'EDIT IN JUKEBOX':'ADD IN JUKEBOX';doc.getElementById('labCrateContinue').hidden=!reference;doc.getElementById('labSavedCount').textContent=entries.length+' / 10';
 const recent=Array.isArray(state.recentInspirations)?state.recentInspirations.filter(e=>e&&typeof e.id==='string'&&typeof e.text==='string').slice(0,3):[];
 // A fresh Crate has one next step. Reveal only sections that contain
 // records; all data stays in the existing native storage and render paths.
 const emptyCrate=!reference&&recent.length===0&&entries.length===0;
 doc.getElementById('labCrateEmpty').hidden=!emptyCrate;
 doc.getElementById('labCrateHeaderSummary').hidden=emptyCrate;
 doc.getElementById('labCrateInspirationSection').hidden=!reference;
 doc.getElementById('labCrateRecentSection').hidden=recent.length===0;
 doc.getElementById('labCrateSavedSection').hidden=entries.length===0;
 doc.getElementById('labCrateLocalNote').hidden=emptyCrate;
 const shelf=doc.getElementById('labRecentInspirations');
 if(shelf&&shelf.dataset.records!==JSON.stringify([reference,recent])){
  shelf.dataset.records=JSON.stringify([reference,recent]);shelf.replaceChildren();
  if(!recent.length){const p=doc.createElement('p');p.className='lab-help';p.textContent='Your last three inspirations appear here automatically.';shelf.append(p)}
  for(const entry of recent){
   const row=doc.createElement('div');row.className='lab-record';const main=doc.createElement('div');main.className='lab-record-main';
   const title=doc.createElement('h3');title.textContent=labInspirationTitle(entry.title,entry.text);
   main.append(title);
   const use=doc.createElement('button');use.type='button';use.className='lab-text-button';use.dataset.labRecent=entry.id;use.textContent=reference===entry.text?'IN USE':'USE';use.disabled=reference===entry.text;use.setAttribute('aria-label','Use inspiration: '+title.textContent);row.append(main,use);shelf.append(row);
  }
 }
 const rows=doc.getElementById('labSavedRows'),stamp=JSON.stringify(entries);
 if(rows.dataset.records!==stamp){
  rows.dataset.records=stamp;rows.replaceChildren();
  if(!entries.length){const empty=doc.createElement('div');empty.className='lab-empty';const p=doc.createElement('p');p.textContent='Save a request beside the Jukebox receipt to keep it here.';const b=doc.createElement('button');b.type='button';b.className='lab-text-button';b.dataset.labAction='jukebox';b.textContent='BACK TO THE JUKEBOX';empty.append(p,b);rows.append(empty)}
  for(const entry of entries.slice().reverse()){
   const row=doc.createElement('div');row.className='lab-record';const main=doc.createElement('div');main.className='lab-record-main';
   const h=doc.createElement('h3');h.textContent=typeof entry.name==='string'&&entry.name.trim()?entry.name:'Untitled crate';const p=doc.createElement('p');p.textContent=(aiNames[entry.ai]||'AI')+' · '+(labRequestSummary(entry.prompt)||'Exact saved request');
   const date=doc.createElement('p');date.className='lab-date';const when=new Date(Number(entry.time));date.textContent=entry.time!==null&&entry.time!==''&&Number(entry.time)>0&&Number.isFinite(when.getTime())?when.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Saved on this device';main.append(h,p,date);
   const actions=doc.createElement('div');actions.className='lab-record-actions';
   const reuse=doc.createElement('button');reuse.type='button';reuse.className='lab-text-button';reuse.dataset.labReplay=String(entry.id);reuse.textContent='REUSE';reuse.setAttribute('aria-label','Reuse exact saved request: '+h.textContent);
   const b=doc.createElement('button');b.type='button';b.className='lab-text-button';b.dataset.labSaved=String(entry.id);b.textContent='OPTIONS';b.setAttribute('aria-label','More options for saved request: '+h.textContent);actions.append(reuse,b);row.append(main,actions);rows.append(row);
  }
 }
 doc.getElementById('labServicePair').textContent=aiNames[ai]+' → '+serviceNames[service];doc.getElementById('labUpdateState').textContent=state.updateSummary||'Check your installed skill';doc.getElementById('labUpdateDetail').textContent=state.updateDetail||'Check GitHub for the latest Gemini Skill ZIP.';
 labSendSkillStatus(state);
 const baseHandoff=ai==='other'?'GO copies your request. Open your AI yourself, paste and send.':state.oneTap===false?'GO copies your request. Then choose OPEN to launch your selected AI.':state.mode==='share'?'GO copies the request and tries sharing it to your selected AI. If unavailable, choose an app from Android’s share menu.':state.mode==='browser'?'GO copies your request and opens your selected AI in the browser. Paste and send when ready.':'GO copies your request and opens the selected AI app. Paste and send when ready. If the app is unavailable, Lab opens its website.';
 const appNote=ai==='gemini'&&state.geminiInstalled===false&&state.mode!=='browser'?' Gemini app not detected — browser fallback will be used.':'';
 doc.getElementById('labHandoffDescription').textContent=baseHandoff+appNote;renderLabHandoff();
}
function labSendSkillStatus(state=labState()){
 const frame=doc.getElementById('labManualFrame');
 if(!frame?.contentWindow)return;
 frame.contentWindow.postMessage({type:'lab-skill-status',ai,service,
  available:ai==='gemini'&&state.updateAvailable===true,
  latest:String(state.updateLatest||'Not checked'),recorded:String(state.updateConfirmed||'Not recorded')
 },location.origin);
}
function labPreferences(){
 const state=labState(),dialog=doc.getElementById('labPreferences');if(dialog.open)return;dialog.querySelectorAll('[name="labHandoff"]').forEach(i=>i.checked=i.value===(state.mode||'share'));dialog.querySelectorAll('[data-lab-pref]').forEach(i=>i.checked=state[i.dataset.labPref]!==false);dialog.querySelector('.lab-dialog-body').scrollTop=0;dialog.showModal();body.classList.add('lab-modal-open');
}
function initLabWorkspace(){
 // Completed setup yields the Jukebox space on the next launch. Keep its
 // original controls and storage inside Preferences, including Change setup.
 try{const setup=JSON.parse(localStorage.getItem('hmg-first-crate-v1')||'null');
  if(setup?.completed===true){doc.getElementById('labSetupPreferences').append(doc.getElementById('firstCrateSetup'));doc.getElementById('labSetupDetails').hidden=false;}
 }catch(e){}
 const jukebox=doc.querySelector('.site');jukebox.id='labJukebox';const mark=doc.createElement('span');mark.className='lab-edition-mark';mark.textContent='LAB';jukebox.querySelector('.brandrow')?.append(mark);
 const services=doc.querySelector('.service-counter'),route=doc.getElementById('routeStatus'),slot=doc.getElementById('labServicePreferences');
 if(services&&slot){slot.append(services);if(route)slot.append(route);doc.getElementById('servicesHeading').textContent='AI & MUSIC';doc.getElementById('aiLabel').textContent='AI ASSISTANT';doc.getElementById('musicLabel').textContent='MUSIC SERVICE'}
 const recording=doc.querySelector('.recording-preference'),recordingSlot=doc.getElementById('labRecordingPreferences');
 if(recording&&recordingSlot){const oldPanel=recording.closest('.listening-preferences');recording.classList.add('lab-choice','lab-toggle');recordingSlot.append(recording);const hardware=doc.getElementById('labRecordingHardware');if(hardware)recording.querySelector('.recording-rocker').replaceWith(hardware.content.firstElementChild.cloneNode(true));if(oldPanel)oldPanel.remove()}
 const trail=doc.querySelector('.poster-go-trail-steps>.poster-go-trail-word:last-child');if(trail)trail.textContent='CONTINUE IN YOUR AI';
 body.classList.add('lab-workspace');body.dataset.labScreen='jukebox';doc.querySelectorAll('.topnav').forEach(nav=>nav.hidden=true);
 // In Android, keep the optional skeptical audit discoverable without making
 // its lengthy explanation compete with the receipt's primary handoff.
 const cheese=doc.querySelector('.decheese-note');
 if(cheese&&cheese.tagName==='P'){
  const panel=doc.createElement('details');panel.className='lab-decheese';
  const summary=doc.createElement('summary');summary.textContent='SMELLS LIKE AI CHEESE?';
  cheese.querySelector('strong')?.remove();
  cheese.before(panel);panel.append(summary,cheese);
 }
 // Keep the original legal wording and external hrefs, but give each a stable
 // reading region instead of running links into unstructured footer text.
 const footer=doc.querySelector('.footer');
 if(footer&&!footer.querySelector('.lab-footer-links')){
  const links=[...footer.querySelectorAll('a')];
  const legal=doc.createElement('p');legal.className='lab-footer-legal';
  legal.textContent='† EST. 2007 is an aesthetic condition, not a legal assertion. No artisanal beard oils were tested on animals.';
  const nav=doc.createElement('nav');nav.className='lab-footer-links';
  nav.setAttribute('aria-label','Information and support');nav.append(...links);
  footer.replaceChildren(legal,nav);
 }
 initLabGuide();
 const heading=doc.querySelector('.receipt-heading');if(heading){const label=doc.createElement('span');while(heading.firstChild)label.appendChild(heading.firstChild);const b=doc.createElement('button');b.type='button';b.className='lab-text-button lab-save-button';b.dataset.labAction='save';b.textContent='SAVE REQUEST';heading.append(label,b)}
 doc.addEventListener('click',event=>{
  const a=event.target.closest('a[href]');if(a){
   const u=new URL(a.href,location.href);
   if(u.protocol==='https:'&&u.origin!==location.origin){
    // The Manual's "More Resources" links live in the parent WebView,
    // while the how-to guide is an iframe. Both must leave via native browser.
    event.preventDefault();window.HipsterLab?.openExternal?.(u.href);return;
   }
   if(u.origin===location.origin){
    if(/\/(?:setup\/?)$/.test(u.pathname)){event.preventDefault();labNavigate('manual');return}
    if(['/','/editions/gig-poster/'].includes(u.pathname)){event.preventDefault();labNavigate('jukebox');return}
   }
  }
  const b=event.target.closest('[data-lab-tab],[data-lab-action],[data-lab-saved],[data-lab-replay],[data-lab-recent]');if(!b)return;
  if(b.dataset.labRecent){window.HipsterLab?.useRecentInspiration?.(b.dataset.labRecent);return}
  if(b.dataset.labTab){labNavigate(b.dataset.labTab);return}if(b.dataset.labReplay){if(window.HipsterLab?.replaySavedRequest)window.HipsterLab.replaySavedRequest(b.dataset.labReplay);else window.HipsterLab?.savedRequest?.(b.dataset.labReplay);return}if(b.dataset.labSaved){window.HipsterLab?.savedRequest?.(b.dataset.labSaved);return}
  const action=b.dataset.labAction;
  if(action==='preferences')labPreferences();else if(action==='close-preferences')doc.getElementById('labPreferences').close();
  else if(action==='inspiration')labOpenInspirationEditor();else if(action==='save')window.HipsterLab?.saveRequest?.(ai,goPrompt(ai,service,mood));else if(action==='check-updates')window.HipsterLab?.checkSkillUpdates?.();else if(action==='updates')window.HipsterLab?.showUpdates?.();else if(action==='jukebox')labNavigate('jukebox');
  else if(action==='services')labPreferences();
  else if(action==='shape-inspiration')labShapeInspiration();
  else if(action==='setup')labCopySetup(b);
 });
 doc.getElementById('labPreferences').addEventListener('close',()=>{body.classList.remove('lab-modal-open');doc.querySelector('[data-lab-action="preferences"]')?.focus({preventScroll:true})});
 doc.getElementById('labPreferences').addEventListener('change',event=>{const i=event.target;if(i.name==='labHandoff')window.HipsterLab?.setPreference?.('mode',i.value);else if(i.dataset.labPref)window.HipsterLab?.setPreference?.(i.dataset.labPref,String(i.checked));renderLabWorkspace()});
 window.HipsterLabStateChanged=()=>{labRefreshState();renderLabWorkspace();renderLabInspiration()};window.HipsterLabBack=()=>{const d=doc.getElementById('labPreferences');if(d.open){d.close();return true}if(labScreen!=='jukebox'){labNavigate('jukebox');return true}return false};renderLabWorkspace();
}

function labShowManualResources(show){doc.getElementById('labMoreResources').hidden=!show;doc.getElementById('labManualGuide').hidden=show;if(!show){const frame=doc.getElementById('labManualFrame');if(frame.contentWindow)frame.contentWindow.location.hash='manual'}doc.getElementById('labManualTitle').scrollIntoView({block:'start'})}
window.addEventListener('message',event=>{if(event.source===doc.getElementById('labManualFrame')?.contentWindow&&event.origin===location.origin&&event.data?.type==='lab-manual-resources')labShowManualResources(true)});
window.addEventListener('message',event=>{
 if(event.source!==doc.getElementById('labManualFrame')?.contentWindow ||
    event.origin!==location.origin || event.data?.type!=='lab-manual-open-jukebox')return;
 labNavigate('jukebox');
 // Keep the user's real selections untouched; show the genuine editor entry.
 const target=doc.getElementById(labInspiration()?'labReviewInspiration':'labAddInspiration');
 if(target&&!target.hidden){labRevealInspiration(target);target.focus({preventScroll:true})}
});
doc.getElementById('labManualReturn').onclick=()=>labShowManualResources(false);

window.addEventListener('message',event=>{if(event.source===doc.getElementById('labManualFrame')?.contentWindow&&event.origin===location.origin&&event.data?.type==='lab-gemini-updates')window.HipsterLab?.showUpdates?.()});
doc.getElementById('labManualFrame')?.addEventListener('load',()=>labSendSkillStatus());
// External Manual links are never loaded in the embedded frame; forward only
// explicit https links to the native system browser after origin/source checks.
window.addEventListener('message',event=>{
 if(event.source!==doc.getElementById('labManualFrame')?.contentWindow ||
    event.origin!==location.origin || event.data?.type!=='lab-manual-external')return;
 if(typeof event.data.url!=='string')return;
 try{
  const url=new URL(event.data.url);
  if(url.protocol==='https:'&&url.origin!==location.origin&&
     !url.username&&!url.password&&!url.port)
   window.HipsterLab?.openExternal?.(url.href);
 }catch(_){}
});
