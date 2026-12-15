const defaults={couple:'nós dois',date:'O NOSSO COMEÇO',headline:'Você é o meu lugar favorito.',story:'Não existe um jeito perfeito de contar como tudo começou. Só sei que, de repente, os dias ficaram mais leves, as risadas mais longas e o futuro um lugar muito mais bonito.',letter:'Em cada vida, em cada versão de mim, eu ainda daria um jeito de te encontrar. Obrigado por fazer do amor uma coisa tão bonita e tão nossa.',signoff:'seu amor ♡',quiz:[{question:'Qual é meu lugar favorito?',options:['Ao seu lado','Em qualquer viagem','Em uma festa'],answer:0},{question:'O que deixa um dia comum mais bonito?',options:['Estar com você','Ganhar um presente','Ficar em casa'],answer:0},{question:'Se eu pudesse escolher de novo...',options:['Escolheria você','Mudaria de cidade','Iria para a praia'],answer:0}],cover:'',coverPath:'',songTitle:'A nossa música',songArtist:'um pedacinho de nós',songData:'',songPath:'',photos:[]};
const ADMIN_EMAIL='faelspenciere@gmail.com';
const STORAGE_BUCKET='namoro-media';
const dbName='nosso-lugar-db',storeName='media';
const $=s=>document.querySelector(s);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const supabaseClient=window.supabase.createClient(window.SUPABASE_CONFIG.url,window.SUPABASE_CONFIG.publishableKey);
let state={...defaults},session=null,legacyDraft=readLegacyDraft(),authMessage='',filmItems=[],filmIndex=0,lightboxIndex=0,filmTimer=null,quizIndex=0,quizScore=0,quizAnswered=false;

function readLegacyDraft(){try{const value=JSON.parse(localStorage.getItem('nossoLugar')||'null');if(!value)return null;const changed=['couple','date','headline','story','letter','signoff','cover','songTitle','songArtist','songData'].some(k=>value[k]&&value[k]!==defaults[k]);return changed||(value.photos||[]).length?value:null}catch{return null}}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(dbName,1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function legacyMediaGet(key){try{const db=await openDB();return await new Promise((resolve,reject)=>{const tx=db.transaction(storeName);const req=tx.objectStore(storeName).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}catch{return null}}
function showToast(message='Tudo salvo para todos ♡'){const el=$('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800)}

function render(){
  const couple=escapeHTML(state.couple||defaults.couple);$('#brandName').textContent=couple;$('#footerBrand').textContent=couple;document.title=`${couple} — Nosso lugar no mundo`;$('#sinceDate').textContent=state.date||defaults.date;
  $('#heroTitle').innerHTML=escapeHTML(state.headline||defaults.headline).replace(/\.$/,'').replace(/(favorito|você|encontrei|amor)/i,'<em>$1</em>');
  $('#storyText').textContent=state.story||defaults.story;$('#storySignature').textContent=`Com amor, ${state.signoff||'sempre.'}`;$('#letterText').textContent=state.letter||defaults.letter;$('#signoff').textContent=state.signoff||defaults.signoff;
  $('#songTitle').textContent=state.songTitle||defaults.songTitle;$('#playerTitle').textContent=state.songTitle||defaults.songTitle;$('#songArtist').textContent=state.songArtist||defaults.songArtist;$('#playerArtist').textContent=state.songArtist||defaults.songArtist;$('#heroPhoto').src=state.cover||'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1200&q=85';
  const gallery=$('#gallery');gallery.innerHTML='';const items=(state.photos||[]).length?state.photos:[
    {url:'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1100&q=85',caption:'lado a lado, sempre'},{url:'https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=900&q=85',caption:'o nosso tipo de felicidade'},{url:'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=900&q=85',caption:'mais um capítulo bonito'},{url:'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1100&q=85',caption:'meu lugar é com você'}];
  items.forEach((photo,i)=>{const card=document.createElement('article');const saved=(state.photos||[]).length>0,canManage=session?.user?.email?.toLowerCase()===ADMIN_EMAIL;card.className=`gallery-card album-photo ${saved?'saved-photo':''}`;const spread=Math.max(-1,Math.min(1,(i-(items.length-1)/2)/Math.max(1,(items.length-1)/2)));card.style.setProperty('--angle',`${spread*24}deg`);card.style.setProperty('--stack',String(i+1));card.style.setProperty('--depth',`${Math.round(Math.abs(spread)*18)}px`);const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.src=photo.url;img.alt=`Lembrança ${i+1} de ${couple}`;img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label',`Abrir lembrança ${i+1}`);card.addEventListener('click',event=>{if(!event.target.closest('.remove-photo'))openLightbox(i)});img.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();card.click()}});const label=document.createElement('div');label.className='gallery-label';label.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span><span>${escapeHTML(photo.caption||'um momento nosso')}</span>`;card.append(img,label);if(saved&&canManage){const remove=document.createElement('button');remove.type='button';remove.className='remove-photo';remove.setAttribute('aria-label',`Remover foto ${i+1}`);remove.title='Remover foto';remove.textContent='×';remove.addEventListener('click',()=>removePhoto(i));card.append(remove)}gallery.append(card)});
  renderFilm(items);renderQuiz();
  const audio=$('#audioPlayer');audio.src=state.songData||'';$('#playButton').textContent='▶';$('.player-card').classList.remove('playing');$('#durationLabel').textContent=state.songData?'TOQUE PARA OUVIR ♡':'SÓ NOSSA ♡';
}

function setupEditor(){
  const form=$('#editorForm'),panel=$('.editor-panel'),intro=$('.editor-intro');form.hidden=true;
  const gate=document.createElement('section');gate.id='authGate';gate.className='auth-gate';gate.innerHTML=`<p>Entre com o e-mail autorizado para editar. Só sua conta pode alterar o conteúdo do site.</p><form id="loginForm"><label>Seu e-mail<input name="email" type="email" autocomplete="email" value="${ADMIN_EMAIL}" required></label><button class="save-button" type="submit">Enviar link de acesso <span>♡</span></button><div class="upload-status" id="loginStatus" aria-live="polite"></div></form>`;
  const sessionBar=document.createElement('div');sessionBar.id='sessionBar';sessionBar.className='session-bar';sessionBar.hidden=true;sessionBar.innerHTML=`<span id="sessionEmail"></span><button class="reset-button" type="button" id="signOut">Sair</button>`;
  const notice=document.createElement('div');notice.id='migrationNotice';notice.className='migration-notice';notice.hidden=true;notice.innerHTML='<p>Há uma versão personalizada salva neste navegador. Quer publicar essas alterações para todos?</p><button type="button" id="publishLocal" class="reset-button">Publicar a versão salva aqui</button>';
  panel.insertBefore(gate,form);panel.insertBefore(sessionBar,form);panel.insertBefore(notice,form);
  const status=$('#uploadStatus');status.setAttribute('aria-live','polite');
  $('#loginForm').addEventListener('submit',sendAccessLink);
  $('#signOut').addEventListener('click',async()=>{await supabaseClient.auth.signOut();session=null;updateEditorAccess()});
  $('#publishLocal').addEventListener('click',publishLegacyDraft);
  $('.editor-intro').textContent='Suas alterações são compartilhadas com todo mundo que abrir o site.';
  $('.privacy-note').textContent='Textos, fotos e música ficam no banco compartilhado do site. Somente a conta autorizada pode fazer alterações.';
  if(!intro)panel.insertBefore(document.createElement('p'),gate);
  updateEditorAccess();
}

function updateEditorAccess(){
  const allowed=session?.user?.email?.toLowerCase()===ADMIN_EMAIL;
  $('#authGate').hidden=allowed;$('#sessionBar').hidden=!allowed;$('#editorForm').hidden=!allowed;$('#sessionEmail').textContent=allowed?session.user.email:'';
  $('#migrationNotice').hidden=!(allowed&&legacyDraft);render();if(allowed)fillEditorForm();
}
function fillEditorForm(){const form=$('#editorForm');form.elements.couple.value=state.couple||'';form.elements.date.value=state.date||'';form.elements.headline.value=state.headline||'';form.elements.story.value=state.story||'';form.elements.letter.value=state.letter||'';form.elements.signoff.value=state.signoff||'';form.elements.quiz.value=quizToText(state.quiz)}
function quizToText(quiz){return (quiz||defaults.quiz).map(item=>[item.question,item.options[item.answer],...item.options.filter((_,i)=>i!==item.answer)].join(' | ')).join('\n')}
function parseQuiz(text){const parsed=text.split(/\r?\n/).map(line=>line.split('|').map(part=>part.trim())).filter(parts=>parts.length>=4&&parts[0]&&parts[1]&&parts[2]&&parts[3]).slice(0,8).map(([question,correct,...wrong])=>({question,options:[correct,...wrong.slice(0,2)],answer:0}));return parsed.length?parsed:defaults.quiz}
async function sendAccessLink(event){
  event.preventDefault();const form=event.currentTarget,email=form.elements.email.value.trim().toLowerCase(),status=$('#loginStatus');
  if(email!==ADMIN_EMAIL){status.textContent='Esse e-mail não tem acesso ao painel.';return}
  status.textContent='Enviando link seguro…';
  const {error}=await supabaseClient.auth.signInWithOtp({email,options:{emailRedirectTo:`${location.origin}${location.pathname}`,shouldCreateUser:true}});
  status.textContent=error?`Não foi possível enviar o link. ${error.message}`:`Link enviado para ${email}. Abra o e-mail neste navegador para liberar a edição.`;
}

async function loadSharedContent(){
  const {data,error}=await supabaseClient.from('namoro_site').select('content').eq('id','main').maybeSingle();
  if(error){console.error('Falha ao carregar o conteúdo compartilhado:',error);return false}
  if(data?.content)state={...defaults,...data.content};render();return true;
}
async function uploadMedia(file,folder){
  if(file.size>50*1024*1024)throw new Error('Cada arquivo precisa ter menos de 50 MB.');
  const safeName=file.name.toLowerCase().replace(/[^a-z0-9.-]+/g,'-').replace(/^-|-$/g,'');const path=`${folder}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
  const {error}=await supabaseClient.storage.from(STORAGE_BUCKET).upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;
  const {data}=supabaseClient.storage.from(STORAGE_BUCKET).getPublicUrl(path);return {path,url:data.publicUrl};
}
async function saveSharedContent(next,files={}){
  if(session?.user?.email?.toLowerCase()!==ADMIN_EMAIL)throw new Error('Entre com o e-mail autorizado antes de salvar.');
  const oldPaths=[next.coverPath,next.songPath,...(next.photos||[]).map(p=>p.path)].filter(Boolean);
  if(files.cover){const saved=await uploadMedia(files.cover,'capas');next.cover=saved.url;next.coverPath=saved.path}
  const additions=[];for(const file of files.photos||[]){const saved=await uploadMedia(file,'fotos');additions.push({path:saved.path,url:saved.url,caption:'um momento nosso'})}next.photos=[...(next.photos||[]),...additions];
  if(files.song){const saved=await uploadMedia(files.song,'musicas');next.songData=saved.url;next.songPath=saved.path;next.songTitle=files.song.name.replace(/\.[^.]+$/,'');next.songArtist='a trilha sonora de nós'}
  const {error}=await supabaseClient.from('namoro_site').upsert({id:'main',content:next,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
  state=next;render();localStorage.removeItem('nossoLugar');showToast();
  const currentPaths=[state.coverPath,state.songPath,...(state.photos||[]).map(p=>p.path)].filter(Boolean);const removed=oldPaths.filter(path=>!currentPaths.includes(path));if(removed.length)await supabaseClient.storage.from(STORAGE_BUCKET).remove(removed);
}

async function removePhoto(index){
  if(session?.user?.email?.toLowerCase()!==ADMIN_EMAIL)return;
  const photo=state.photos?.[index];if(!photo)return;
  if(!confirm('Remover esta foto do álbum?'))return;
  const next={...state,photos:state.photos.filter((_,i)=>i!==index)};
  try{const {error}=await supabaseClient.from('namoro_site').upsert({id:'main',content:next,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;state=next;render();showToast('Foto removida do álbum ♡');if(photo.path){const {error:storageError}=await supabaseClient.storage.from(STORAGE_BUCKET).remove([photo.path]);if(storageError)console.warn('Foto removida do álbum; limpeza do arquivo pendente:',storageError)}}catch(error){showToast('Não foi possível remover a foto.');console.error(error)}
}

function renderFilm(items){
  filmItems=items||[];filmIndex=0;if(!filmItems.length)return;paintFilm();clearInterval(filmTimer);filmTimer=setInterval(()=>{filmIndex=(filmIndex+1)%filmItems.length;paintFilm()},4600);
}
function paintFilm(){const photo=filmItems[filmIndex];if(!photo)return;const image=$('#filmImage');image.classList.remove('film-enter');image.src=photo.url;image.alt=photo.caption||`Lembrança ${filmIndex+1}`;requestAnimationFrame(()=>image.classList.add('film-enter'));$('#filmCaption').textContent=photo.caption||'um momento nosso';$('#filmCount').textContent=`${String(filmIndex+1).padStart(2,'0')} / ${String(filmItems.length).padStart(2,'0')}`}
function toggleFilm(){const button=$('#filmToggle');if(filmTimer){clearInterval(filmTimer);filmTimer=null;button.textContent='▶ Reproduzir';button.setAttribute('aria-pressed','false')}else{filmTimer=setInterval(()=>{filmIndex=(filmIndex+1)%filmItems.length;paintFilm()},4600);button.textContent='Ⅱ Pausar';button.setAttribute('aria-pressed','true')}}
function openLightbox(index){if(!filmItems.length)return;lightboxIndex=(index+filmItems.length)%filmItems.length;const lightbox=$('#photoLightbox');lightbox.classList.add('open');lightbox.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';$('#lightboxImage').src=filmItems[lightboxIndex].url;$('#lightboxImage').alt=filmItems[lightboxIndex].caption||`Lembrança ${lightboxIndex+1}`;$('#lightboxCaption').textContent=filmItems[lightboxIndex].caption||'um momento nosso';$('#lightboxCount').textContent=`${lightboxIndex+1} / ${filmItems.length}`}
function moveLightbox(direction){if(!$('#photoLightbox').classList.contains('open'))return;openLightbox(lightboxIndex+direction)}
function closeLightbox(){const lightbox=$('#photoLightbox');lightbox.classList.remove('open');lightbox.setAttribute('aria-hidden','true');document.body.style.overflow=''}
function renderQuiz(){const quiz=state.quiz?.length?state.quiz:defaults.quiz;quizIndex=0;quizScore=0;quizAnswered=false;showQuizQuestion(quiz)}
function showQuizQuestion(quiz=state.quiz?.length?state.quiz:defaults.quiz){const card=$('#quizCard');if(!card)return;if(quizIndex>=quiz.length){card.innerHTML=`<div class="quiz-result"><span class="quiz-spark">✦ ♡ ✦</span><div class="section-kicker">RESULTADO DO NOSSO QUIZ</div><h3>${quizScore===quiz.length?'Você conhece cada detalhe do nosso amor.':'Cada resposta é mais um motivo para lembrar de nós.'}</h3><p>Você acertou <strong>${quizScore}</strong> de <strong>${quiz.length}</strong> — e ganhou um beijo de prêmio. ♡</p><button class="quiz-restart" type="button">Jogar de novo</button></div>`;card.querySelector('.quiz-restart').addEventListener('click',()=>{quizIndex=0;quizScore=0;showQuizQuestion(quiz)});return}
 const item=quiz[quizIndex],letters=['A','B','C'];card.innerHTML=`<div class="quiz-progress"><span>PERGUNTA ${String(quizIndex+1).padStart(2,'0')}</span><span>${String(quiz.length).padStart(2,'0')} NO TOTAL</span></div><div class="quiz-meter"><i style="width:${(quizIndex/quiz.length)*100}%"></i></div><h3>${escapeHTML(item.question)}</h3><div class="quiz-options">${item.options.map((option,i)=>`<button type="button" class="quiz-option" data-answer="${i}"><span>${letters[i]}</span>${escapeHTML(option)}</button>`).join('')}</div><div class="quiz-feedback" aria-live="polite"></div><button class="quiz-next" type="button" hidden>Próxima pergunta ↗</button>`;
 card.querySelectorAll('.quiz-option').forEach(button=>button.addEventListener('click',()=>{if(quizAnswered)return;quizAnswered=true;const choice=Number(button.dataset.answer),correct=choice===item.answer;if(correct)quizScore++;card.querySelectorAll('.quiz-option').forEach((option,i)=>{option.disabled=true;if(i===item.answer)option.classList.add('correct');if(i===choice&&!correct)option.classList.add('incorrect')});card.querySelector('.quiz-feedback').textContent=correct?'Acertou — você sabe mesmo de nós. ♡':'Quase! A resposta certa sempre tem um pedacinho de nós. ♡';const next=card.querySelector('.quiz-next');next.hidden=false;next.textContent=quizIndex===quiz.length-1?'Ver resultado ↗':'Próxima pergunta ↗'}));
 card.querySelector('.quiz-next').addEventListener('click',()=>{if(!quizAnswered)return;quizIndex++;quizAnswered=false;showQuizQuestion(quiz)});
}
$('#filmToggle').addEventListener('click',toggleFilm);
$('#filmFrame').addEventListener('click',()=>openLightbox(filmIndex));
$('#lightboxClose').addEventListener('click',closeLightbox);$('#photoLightbox').addEventListener('click',event=>{if(event.target.id==='photoLightbox')closeLightbox()});$('#lightboxPrev').addEventListener('click',()=>moveLightbox(-1));$('#lightboxNext').addEventListener('click',()=>moveLightbox(1));
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeLightbox();if(event.key==='ArrowLeft')moveLightbox(-1);if(event.key==='ArrowRight')moveLightbox(1)});

$('#editorForm').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget,status=$('#uploadStatus');const next={...state,couple:form.elements.couple.value.trim()||defaults.couple,date:form.elements.date.value.trim()||defaults.date,headline:form.elements.headline.value.trim()||defaults.headline,story:form.elements.story.value.trim()||defaults.story,letter:form.elements.letter.value.trim()||defaults.letter,signoff:form.elements.signoff.value.trim()||defaults.signoff,quiz:parseQuiz(form.elements.quiz.value)};
  status.textContent='Salvando para todos…';try{await saveSharedContent(next,{cover:form.elements.cover.files[0]||null,photos:[...form.elements.photos.files],song:form.elements.song.files[0]||null});form.elements.cover.value='';form.elements.photos.value='';form.elements.song.value='';status.textContent='';}catch(error){status.textContent=`Não foi possível salvar. ${error.message}`}
});

async function publishLegacyDraft(){
  if(!legacyDraft)return;const button=$('#publishLocal'),status=$('#uploadStatus');button.disabled=true;status.textContent='Preparando a versão salva…';
  try{const old={...legacyDraft},next={...defaults,...old,photos:[]};let cover=await legacyMediaGet('cover');if(cover)next.cover='';else if((old.cover||'').startsWith('blob:'))next.cover='';
    if(cover){const saved=await uploadMedia(cover,'capas');next.cover=saved.url;next.coverPath=saved.path}
    for(const photo of old.photos||[]){if(photo.key){const blob=await legacyMediaGet(photo.key);if(blob){const saved=await uploadMedia(blob,'fotos');next.photos.push({path:saved.path,url:saved.url,caption:photo.caption||'um momento nosso'});continue}}if(photo.url&&!photo.url.startsWith('blob:'))next.photos.push(photo)}
    const song=await legacyMediaGet('song');if(song){const saved=await uploadMedia(song,'musicas');next.songData=saved.url;next.songPath=saved.path}else if((old.songData||'').startsWith('blob:'))next.songData='';
    await saveSharedContent(next);legacyDraft=null;updateEditorAccess();status.textContent='';
  }catch(error){button.disabled=false;status.textContent=`Não foi possível publicar essa versão. ${error.message}`}
}

$('#openEditor').addEventListener('click',()=>{$('#editorOverlay').classList.add('open');$('#editorOverlay').setAttribute('aria-hidden','false');document.body.style.overflow='hidden';updateEditorAccess()});
function closeEditor(){$('#editorOverlay').classList.remove('open');$('#editorOverlay').setAttribute('aria-hidden','true');document.body.style.overflow=''}
$('#closeEditor').addEventListener('click',closeEditor);$('#editorOverlay').addEventListener('click',event=>{if(event.target.id==='editorOverlay')closeEditor()});document.addEventListener('keydown',event=>{if(event.key==='Escape')closeEditor()});
$('#playButton').addEventListener('click',()=>{const audio=$('#audioPlayer');if(!audio.src){$('#openEditor').click();return}if(audio.paused){audio.play().then(()=>{$('.player-card').classList.add('playing');$('#playButton').textContent='Ⅱ'}).catch(()=>{})}else{audio.pause();$('.player-card').classList.remove('playing');$('#playButton').textContent='▶'}});
$('#audioPlayer').addEventListener('ended',()=>{$('.player-card').classList.remove('playing');$('#playButton').textContent='▶'});
$('#audioPlayer').addEventListener('timeupdate',()=>{const audio=$('#audioPlayer'),ratio=audio.duration?audio.currentTime/audio.duration:0;$('.progress-track span').style.width=`${ratio*100}%`;if(audio.duration){const fmt=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;$('.player-time span:first-child').textContent=fmt(audio.currentTime);$('#durationLabel').textContent=fmt(audio.duration)}});
$('#addMemory').addEventListener('click',()=>{$('#openEditor').click();if(!$('#editorForm').hidden)$('#editorForm').elements.photos.click()});
$('#resetContent').addEventListener('click',async()=>{if(!confirm('Voltar o conteúdo compartilhado ao começo?'))return;const old=state;try{await saveSharedContent({...defaults,photos:[]});const paths=[old.coverPath,old.songPath,...(old.photos||[]).map(p=>p.path)].filter(Boolean);if(paths.length)await supabaseClient.storage.from(STORAGE_BUCKET).remove(paths);closeEditor()}catch(error){$('#uploadStatus').textContent=`Não foi possível restaurar. ${error.message}`}});

setupEditor();render();
supabaseClient.auth.onAuthStateChange((_event,nextSession)=>{session=nextSession?.user?.email?.toLowerCase()===ADMIN_EMAIL?nextSession:null;updateEditorAccess()});
(async()=>{const [{data:{session:current}}]=await Promise.all([supabaseClient.auth.getSession(),loadSharedContent()]);session=current?.user?.email?.toLowerCase()===ADMIN_EMAIL?current:null;updateEditorAccess()})();

