const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const KEY = "quizverse_v1";
const defaultState = {
  quizzes: [
    {id:"demo1",title:"Kiến thức tổng hợp",subject:"Tổng hợp",description:"Bộ đề mẫu để trải nghiệm website học tập.",questions:[
      {id:"q1",text:"Thủ đô của Việt Nam là thành phố nào?",options:["Đà Nẵng","Hà Nội","Huế","TP. Hồ Chí Minh"],correct:1,explanation:"Hà Nội là thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam.",topic:"Địa lý"},
      {id:"q2",text:"Hành tinh nào gần Mặt Trời nhất?",options:["Sao Kim","Trái Đất","Sao Thủy","Sao Hỏa"],correct:2,explanation:"Sao Thủy là hành tinh nằm gần Mặt Trời nhất.",topic:"Khoa học"},
      {id:"q3",text:"Kết quả của 12 × 8 là bao nhiêu?",options:["86","96","108"," ouv"],correct:1,explanation:"12 × 8 = 96.",topic:"Toán học"},
      {id:"q4",text:"Cơ quan nào thực hiện chức năng bơm máu đi khắp cơ thể?",options:["Phổi","Gan","Tim","Thận"],correct:2,explanation:"Tim co bóp để bơm máu qua hệ tuần hoàn.",topic:"Sinh học"},
      {id:"q5",text:"Nước sôi ở khoảng bao nhiêu độ C tại áp suất khí quyển tiêu chuẩn?",options:["50°C","80°C","100°C","120°C"],correct:2,explanation:"Ở áp suất khí quyển tiêu chuẩn, nước sôi ở khoảng 100°C.",topic:"Khoa học"}
    ]}
  ], progress:{}, history:[], wrong:[], chats:[], theme:"light"
};
let state = loadState(), page="dashboard", activeQuiz=null, session=null, chatId=null;
state.profileName = state.profileName || "";

function loadState(){
  try{
    const saved=JSON.parse(localStorage.getItem(KEY)||"{}");
    const merged={...defaultState,...saved};
    const normalizeQuestion=(q,i)=>({
      id:String(q?.id||`migrated_${i}_${Math.random().toString(36).slice(2,7)}`),
      text:String(q?.text||q?.question||"").trim(),
      options:Array.isArray(q?.options)?q.options.map(x=>String(x??"")).filter(Boolean):[],
      correct:Number.isInteger(Number(q?.correct))?Number(q.correct):0,
      explanation:String(q?.explanation||""),
      topic:String(q?.topic||"")
    });
    merged.quizzes=(Array.isArray(saved.quizzes)?saved.quizzes:defaultState.quizzes).map((q,i)=>({
      id:String(q?.id||`quiz_${i}`),title:String(q?.title||"Bộ đề chưa đặt tên"),
      subject:String(q?.subject||""),description:String(q?.description||""),
      questions:(Array.isArray(q?.questions)?q.questions:[]).map(normalizeQuestion).filter(q=>q.text&&q.options.length>=2&&q.correct>=0&&q.correct<q.options.length)
    })).filter(q=>q.questions.length);
    if(!merged.quizzes.length) merged.quizzes=defaultState.quizzes;
    merged.progress=merged.progress&&typeof merged.progress==="object"?merged.progress:{};
    merged.history=Array.isArray(merged.history)?merged.history:[];
    merged.wrong=Array.isArray(merged.wrong)?merged.wrong:[];
    merged.chats=Array.isArray(merged.chats)?merged.chats:[];
    return merged;
  }catch{return structuredClone(defaultState)}
}
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function id(){return "id"+Math.random().toString(36).slice(2,10)}
function fmtDate(){return new Intl.DateTimeFormat("vi-VN",{weekday:"long",day:"numeric",month:"long"}).format(new Date())}
$("#today").textContent=fmtDate();
function navigate(p){page=p;$("#sidebar").classList.remove("open");$$(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===p));$("#pageName").textContent=({dashboard:"Tổng quan",library:"Thư viện đề",create:"Tạo đề thủ công",documents:"AI tạo đề từ tài liệu",tutor:"AI gia sư",review:"Sổ tay câu sai",stats:"Thống kê học tập",study:"Luyện tập"})[p]||"Học tập";render()}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
$("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");
$("#themeToggle").onclick=()=>{state.theme=state.theme==="dark"?"light":"dark";document.body.classList.toggle("dark",state.theme==="dark");save();toast("Đã đổi giao diện")};
document.body.classList.toggle("dark",state.theme==="dark");

function allAttempts(){return state.history||[]}
function totals(){const h=allAttempts();return {done:h.length,correct:h.reduce((n,x)=>n+x.correct,0),answered:h.reduce((n,x)=>n+x.total,0),accuracy:h.reduce((n,x)=>n+x.total,0)?Math.round(h.reduce((n,x)=>n+x.correct,0)/h.reduce((n,x)=>n+x.total,0)*100):0}}
function syncProfile(){
  const name=state.profileName||"Học viên";
  const initials=name.trim().split(/\\s+/).slice(-2).map(x=>x[0]||"").join("").toUpperCase().slice(0,2)||"HV";
  if($("#sideName"))$("#sideName").textContent=name;
  if($("#sideAvatar"))$("#sideAvatar").textContent=initials;
  if($("#profileEdit"))$("#profileEdit").textContent=initials;
}
function render(){syncProfile();const root=$("#app");if(page==="dashboard")root.innerHTML=dashboard();else if(page==="library")root.innerHTML=library();else if(page==="create")root.innerHTML=createPage();else if(page==="documents")root.innerHTML=documentsPage();else if(page==="tutor")root.innerHTML=tutorPage();else if(page==="review")root.innerHTML=reviewPage();else if(page==="stats")root.innerHTML=statsPage();else if(page==="study")root.innerHTML=studyPage();bindPage()}
function dashboard(){const t=totals(),qs=state.quizzes.length;return `
  <h1>Chào ${esc(state.profileName||"bạn")}! 👋</h1><p class="sub">Mỗi câu hỏi hôm nay là một bước tiến gần hơn đến mục tiêu của bạn.</p>
  <div class="grid stats-grid">
    <div class="stat"><div class="stat-top">Bộ đề của bạn <span class="stat-icon">▤</span></div><strong>${qs}</strong><small>Bộ đề trong thư viện</small></div>
    <div class="stat"><div class="stat-top">Lượt học <span class="stat-icon">✎</span></div><strong>${t.done}</strong><small>Lần hoàn thành bài học</small></div>
    <div class="stat"><div class="stat-top">Câu đã trả lời <span class="stat-icon">✓</span></div><strong>${t.answered}</strong><small>Tổng câu trong lịch sử</small></div>
    <div class="stat"><div class="stat-top">Độ chính xác <span class="stat-icon">↗</span></div><strong>${t.accuracy}%</strong><small>Tính trên các lượt đã lưu</small></div>
  </div>
  <div class="grid two-col"><section class="card"><div class="card-head"><h2>Tiếp tục học tập</h2><button class="btn secondary small" data-go="library">Xem thư viện</button></div><div class="list">${state.quizzes.slice(0,3).map(q=>`<div class="list-row"><div class="stat-icon">✎</div><div class="grow"><b>${esc(q.title)}</b><small>${esc(q.subject||"Chưa phân loại")} · ${q.questions.length} câu hỏi</small></div><button class="btn small" data-start="${q.id}">Học ngay</button></div>`).join("")}</div></section>
  <section class="card"><div class="card-head"><h2>Trợ lý học tập AI</h2><span class="tag">SMART AI</span></div><p class="muted">Hỏi đáp kiến thức, giải thích câu sai hoặc tạo bộ đề từ tài liệu của bạn.</p><div class="list"><button class="list-row" data-go="tutor"><span class="stat-icon">◉</span><span class="grow"><b>Trò chuyện với AI gia sư</b><small>Giải thích kiến thức theo cách dễ hiểu</small></span>→</button><button class="list-row" data-go="documents"><span class="stat-icon">✧</span><span class="grow"><b>Tạo đề từ tài liệu</b><small>PDF, Word, PowerPoint và hình ảnh</small></span>→</button></div></section></div>
  <section class="card"><div class="card-head"><h2>Lịch sử học gần đây</h2><button class="btn ghost small" data-go="stats">Xem thống kê</button></div>${historyRows()}</section>`}
function historyRows(){const h=allAttempts().slice(-5).reverse();return h.length?h.map(x=>`<div class="list-row"><div class="stat-icon">✓</div><div class="grow"><b>${esc(x.title)}</b><small>${new Date(x.date).toLocaleString("vi-VN")}</small></div><span class="tag">${x.total?Math.round(x.correct/x.total*100):0}%</span></div>`).join(""):`<div class="empty">Chưa có lịch sử. Hãy bắt đầu một bộ đề nhé!</div>`}
function library(){return `<h1>Thư viện đề thi</h1><p class="sub">Quản lý và luyện tập với những bộ câu hỏi của bạn.</p><div class="card"><div class="card-head"><input class="input" id="searchQuiz" placeholder="Tìm kiếm bộ đề..." style="max-width:390px"><button class="btn" data-go="create">＋ Tạo bộ đề</button></div><div class="list" id="quizList">${quizRows(state.quizzes)}</div></div>`}
function quizRows(list){return list.length?list.map(q=>`<div class="list-row"><div class="stat-icon">▤</div><div class="grow"><b>${esc(q.title)}</b><small>${esc(q.subject||"Chưa phân loại")} · ${q.questions.length} câu</small></div><button class="btn secondary small" data-start="${q.id}">Luyện tập</button><button class="btn ghost small" data-edit="${q.id}">Sửa</button><button class="btn danger small" data-delete="${q.id}">Xóa</button></div>`).join(""):`<div class="empty">Chưa có bộ đề nào.</div>`}
function createPage(){return `<h1>Tạo bộ đề thủ công</h1><p class="sub">Tạo câu hỏi, đáp án và lời giải của riêng bạn.</p><div class="card"><div class="form-grid"><div class="field"><label>Tên bộ đề</label><input class="input" id="quizTitle" placeholder="Ví dụ: Ôn tập chương 1"></div><div class="field"><label>Môn học / chủ đề</label><input class="input" id="quizSubject" placeholder="Ví dụ: Sinh học"></div></div><div class="field"><label>Mô tả</label><input class="input" id="quizDescription" placeholder="Mô tả ngắn về bộ đề"></div><div id="questionEditor"></div><div class="actions"><button class="btn secondary" id="addQuestion">＋ Thêm câu hỏi</button><button class="btn" id="saveQuiz">Lưu bộ đề</button></div></div>`}
function addQuestionEditor(q={}){const wrap=document.createElement("div");wrap.className="question-edit card";wrap.innerHTML=`<div class="card-head"><h3>Câu hỏi <span class="qnum"></span></h3><button class="btn danger small remove-q">Xóa câu</button></div><div class="field"><label>Nội dung câu hỏi</label><textarea class="qtext" placeholder="Nhập nội dung câu hỏi...">${esc(q.text||"")}</textarea></div><div class="form-grid">${[0,1,2,3].map((n)=>`<div class="field"><label>Đáp án ${"ABCD"[n]}</label><input class="input opt" value="${esc(q.options?.[n]||"")}" placeholder="Nội dung đáp án"></div>`).join("")}</div><div class="form-grid"><div class="field"><label>Đáp án đúng</label><select class="correct">${[0,1,2,3].map(n=>`<option value="${n}" ${q.correct===n?"selected":""}>${"ABCD"[n]}</option>`).join("")}</select></div><div class="field"><label>Chủ đề</label><input class="input topic" value="${esc(q.topic||"")}"></div></div><div class="field"><label>Giải thích</label><textarea class="explanation" placeholder="Giải thích vì sao đáp án đúng...">${esc(q.explanation||"")}</textarea></div>`;$("#questionEditor").appendChild(wrap);refreshQNums();wrap.querySelector(".remove-q").onclick=()=>{wrap.remove();refreshQNums()}}
function refreshQNums(){$$(".question-edit").forEach((x,i)=>x.querySelector(".qnum").textContent=i+1)}
function documentsPage(){return `<h1>Tạo đề từ tài liệu <span class="tag">TRỢ LÝ AI</span></h1><p class="sub">Chọn tài liệu từ máy tính, kiểm tra nội dung trích xuất rồi tạo bộ câu hỏi ôn tập.</p>
<div class="document-layout">
<section class="card document-source"><div class="card-head"><h2>① Tài liệu của bạn</h2><span class="tag">TẢI TỪ MÁY TÍNH</span></div>
<label class="dropzone document-drop" id="documentDrop" for="docFile"><div class="symbol">⇧</div><b>Kéo thả tệp vào đây</b><p class="muted">hoặc chọn tệp trực tiếp từ laptop / máy tính</p><span class="btn secondary">Chọn tài liệu</span><small>PDF · DOCX · PPTX · TXT · PNG · JPG (tối đa khuyến nghị 20 MB)</small><input type="file" id="docFile" accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg" hidden></label>
<div id="fileStatus" class="file-status">Chưa có tài liệu được chọn.</div><div class="field"><label>Nội dung trích xuất – có thể chỉnh sửa</label><textarea id="docText" placeholder="Sau khi chọn tệp, nội dung tài liệu sẽ hiển thị tại đây..." style="min-height:260px"></textarea></div></section>
<section class="card document-settings"><div class="card-head"><h2>② Cấu hình đề thi</h2></div>
<div class="field"><label>Tên bộ đề</label><input class="input" id="docTitle" placeholder="Ví dụ: Ôn tập chương 1"></div>
<div class="field"><label>Môn học / chủ đề</label><input class="input" id="docSubject" placeholder="Ví dụ: Lịch sử"></div>
<div class="form-grid"><div class="field"><label>Số câu hỏi</label><select id="docCount"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></div><div class="field"><label>Độ khó</label><select id="docDifficulty"><option>Dễ</option><option>Trung bình</option><option>Khó</option><option selected>Hỗn hợp</option></select></div></div>
<div class="field"><label>Loại câu hỏi</label><select id="docType"><option>Một đáp án đúng</option><option>Đúng/Sai</option></select></div>
<label class="checkline"><input type="checkbox" id="docExplain" checked> Tạo lời giải chi tiết</label>
<button class="btn" id="generateDoc" style="width:100%;margin-top:15px">✧ Tạo đề bằng AI</button><button class="btn ghost" id="checkAI" style="width:100%;margin-top:8px">Kiểm tra kết nối AI</button><div id="aiStatus" class="muted" style="font-size:12px;margin-top:8px">Chưa kiểm tra cấu hình AI.</div><p class="muted" style="font-size:11px;line-height:1.6">Nội dung tài liệu sẽ được gửi đến nhà cung cấp AI để tạo câu hỏi. Hãy kiểm tra lại câu hỏi và đáp án trước khi sử dụng.</p>
</section></div><section class="card hidden" id="generatedWrap"><div class="card-head"><h2>③ Xem trước bộ đề</h2><button class="btn" id="saveGenerated">Lưu vào thư viện</button></div><div id="generatedQuestions"></div></section>`}
function tutorPage(){return `<h1>AI gia sư <span class="tag">YOUR AI TUTOR</span></h1><p class="sub">Đặt câu hỏi, nhờ giải thích hoặc yêu cầu AI giúp bạn ôn tập.</p><div class="card chat"><div class="card-head"><div><h2 style="margin:0">Trợ lý học tập</h2><small class="muted">Trả lời bằng tiếng Việt</small></div><button class="btn ghost small" id="newChat">＋ Hội thoại mới</button></div><div class="chat-messages" id="chatMessages"></div><div class="pill-row" style="margin:8px 0"><button class="pill" data-prompt="Hãy giải thích một kiến thức khó theo cách dễ hiểu và có ví dụ.">Giải thích kiến thức</button><button class="pill" data-prompt="Hãy giúp tôi lập kế hoạch ôn tập hiệu quả.">Kế hoạch ôn tập</button><button class="pill" data-prompt="Hãy tạo 5 câu hỏi trắc nghiệm để tôi luyện tập.">Luyện tập</button></div><div class="chat-compose"><textarea id="chatInput" placeholder="Nhập câu hỏi của bạn..."></textarea><button class="btn" id="sendChat">Gửi</button></div></div>`}
function reviewPage(){return `<h1>Sổ tay câu sai</h1><p class="sub">Những câu bạn đã trả lời sai sẽ được lưu lại để ôn tập.</p><div class="card"><div class="card-head"><h2>${state.wrong.length} câu cần xem lại</h2><button class="btn secondary small" data-go="tutor">Hỏi AI gia sư</button></div>${state.wrong.length?state.wrong.map((w,i)=>`<div class="review-item"><b>${i+1}. ${esc(w.text)}</b><p class="muted">Đáp án đúng: ${esc(w.answer)} · ${esc(w.quizTitle)}</p><p>${esc(w.explanation||"Chưa có giải thích.")}</p></div>`).join(""):`<div class="empty"><div class="big">✦</div>Bạn chưa có câu sai nào được lưu.</div>`}</div>`}
function statsPage(){const t=totals(),topics={};state.quizzes.forEach(q=>q.questions.forEach(x=>topics[x.topic||"Khác"]=(topics[x.topic||"Khác"]||0)+1));return `<h1>Thống kê học tập</h1><p class="sub">Theo dõi quá trình học và mức độ tiến bộ của bạn.</p><div class="grid stats-grid"><div class="stat"><div class="stat-top">Lượt học</div><strong>${t.done}</strong></div><div class="stat"><div class="stat-top">Câu đã trả lời</div><strong>${t.answered}</strong></div><div class="stat"><div class="stat-top">Câu đúng</div><strong>${t.correct}</strong></div><div class="stat"><div class="stat-top">Độ chính xác</div><strong>${t.accuracy}%</strong></div></div><div class="card"><h2>Phân bố câu hỏi theo chủ đề</h2>${Object.entries(topics).map(([k,v])=>`<div class="bar-row"><span>${esc(k)}</span><div class="bar"><span style="width:${Math.min(100,v/Math.max(1,...Object.values(topics))*100)}%"></span></div><b>${v}</b></div>`).join("")||'<div class="empty">Chưa có dữ liệu.</div>'}</div><div class="card"><h2>Lịch sử làm bài</h2>${historyRows()}</div>`}
function studyPage(){
  if(!session || !session.questions.length) return `<div class="card question-box"><h2>Chưa có câu hỏi để luyện tập</h2><p class="muted">Bộ đề này chưa có câu hỏi hợp lệ.</p><button class="btn" data-go="library">Quay lại thư viện</button></div>`;
  const q=session.questions[session.index];
  const chosen=session.answers[q.id];
  return `<div class="question-box"><button class="btn ghost small" id="exitStudy">← Thoát phiên học</button><div class="card" style="margin-top:15px"><div class="q-meta"><span>${esc(activeQuiz?.title || "Bài luyện tập")}</span><span>Câu ${session.index+1}/${session.questions.length}</span></div><div class="progress"><span style="width:${(session.index+1)/session.questions.length*100}%"></span></div><div class="q-title">${esc(q.text)}</div><div id="answers">${q.options.map((o,i)=>`<button type="button" class="answer ${chosen===i?"chosen":""}" data-answer="${i}"><span class="letter">${"ABCD"[i]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="feedback"></div><div class="actions" style="justify-content:space-between;margin-top:20px"><button class="btn ghost" id="prevQ" ${session.index===0?"disabled":""}>Câu trước</button><div class="actions"><button class="btn secondary" id="askThis">Hỏi AI câu này</button><button class="btn" id="nextQ">${session.index===session.questions.length-1?"Hoàn thành":"Câu tiếp theo →"}</button></div></div></div></div>`;
}
function finishStudy(){
  const finished = session;
  const correct=finished.questions.filter(q=>finished.answers[q.id]===q.correct).length;
  state.history.push({title:activeQuiz?.title||"Bài luyện tập",total:finished.questions.length,correct,date:new Date().toISOString()});
  save();
  const pct=Math.round(correct/finished.questions.length*100);
  session=null;
  return `<div class="card question-box" style="text-align:center;padding:40px"><div style="font-size:45px">🎉</div><h1>Hoàn thành phiên học!</h1><p class="sub">Bạn đã hoàn thành phần học của mình.</p><strong style="font-size:48px;color:var(--primary)">${pct}%</strong><p>${correct}/${finished.questions.length} câu đúng trong phiên này</p><div class="actions" style="justify-content:center"><button class="btn" data-go="dashboard">Về tổng quan</button><button class="btn secondary" data-go="review">Ôn câu sai</button></div></div>`;
}
function startQuiz(qid,opts={}){
  const quiz=state.quizzes.find(q=>q.id===qid);
  if(!quiz){toast("Không tìm thấy bộ đề. Hãy tải lại trang.");return}
  activeQuiz=quiz;
  let questions=(Array.isArray(quiz.questions)?quiz.questions:[]).filter(q=>
    q && typeof q.text==="string" && q.text.trim() &&
    Array.isArray(q.options) && q.options.length>=2 &&
    Number.isInteger(Number(q.correct)) && Number(q.correct)>=0 && Number(q.correct)<q.options.length
  ).map((q,i)=>({...q,id:String(q.id||`${quiz.id}_q${i}`),options:q.options.map(String),correct:Number(q.correct)}));
  if(opts.hideKnown) questions=questions.filter(q=>(Number(state.progress[q.id]?.streak)||0)<(opts.mastery||2));
  if(opts.shuffle) questions.sort(()=>Math.random()-.5);
  const size=Math.max(1,Number(opts.chunk)||questions.length);
  questions=questions.slice(0,size);
  if(!questions.length){toast("Không có câu hỏi hợp lệ để luyện tập. Hãy kiểm tra bộ đề hoặc tắt tùy chọn ẩn câu đã thuộc.");return}
  if(opts.shuffleAnswers) questions=questions.map(q=>{
    const pairs=q.options.map((v,i)=>({v,correct:i===q.correct})).sort(()=>Math.random()-.5);
    return {...q,options:pairs.map(x=>x.v),correct:pairs.findIndex(x=>x.correct)};
  });
  session={questions,index:0,answers:{},opts:{autoExplain:true,autoNext:false,...opts}};
  page="study";
  $("#pageName").textContent="Luyện tập";
  $$(".nav-item[data-page]").forEach(b=>b.classList.remove("active"));
  render();
  window.scrollTo({top:0,behavior:"smooth"});
}
function bindPage(){
  $$("[data-go]").forEach(b=>b.onclick=()=>navigate(b.dataset.go));
  $$("[data-start]").forEach(b=>b.onclick=()=>showStudyOptions(b.dataset.start));
  $$("[data-delete]").forEach(b=>b.onclick=()=>{if(confirm("Xóa bộ đề này?")){state.quizzes=state.quizzes.filter(q=>q.id!==b.dataset.delete);save();render()}});
  $$("[data-edit]").forEach(b=>b.onclick=()=>editQuiz(b.dataset.edit));
  if($("#searchQuiz"))$("#searchQuiz").oninput=e=>$("#quizList").innerHTML=quizRows(state.quizzes.filter(q=>q.title.toLowerCase().includes(e.target.value.toLowerCase())||(q.subject||"").toLowerCase().includes(e.target.value.toLowerCase())));
  if($("#addQuestion")){$("#addQuestion").onclick=()=>addQuestionEditor();addQuestionEditor();$("#saveQuiz").onclick=saveQuiz}
  if($("#docFile"))bindDocumentUpload();
  if($("#generateDoc"))$("#generateDoc").onclick=generateFromDocument;
  if($("#checkAI"))$("#checkAI").onclick=checkAIConnection;
  if($("#sendChat")){$("#sendChat").onclick=sendChat;$("#newChat").onclick=()=>{chatId=id();renderChat()};$$("[data-prompt]").forEach(b=>b.onclick=()=>{ $("#chatInput").value=b.dataset.prompt;sendChat()});renderChat()}
  if($("#profileEdit"))$("#profileEdit").onclick=editProfile;
  if($("#exitStudy"))$("#exitStudy").onclick=()=>{if(confirm("Thoát phiên học? Tiến độ câu trả lời trong phiên chưa hoàn thành sẽ không được ghi vào lịch sử.")){session=null;navigate("library")}};
  if($("#answers")){$$("#answers .answer").forEach(b=>b.onclick=()=>answerQuestion(Number(b.dataset.answer)));$("#nextQ").onclick=nextQuestion;$("#prevQ").onclick=()=>{session.index--;render()};$("#askThis").onclick=()=>{const q=session.questions[session.index];chatId=id();navigate("tutor");setTimeout(()=>{$("#chatInput").value=`Hãy giải thích câu hỏi này: ${q.text}\nCác lựa chọn: ${q.options.join(" | ")}\nĐáp án đúng: ${q.options[q.correct]}\nGiải thích: ${q.explanation||"Chưa có."}`;sendChat()},50)};showFeedback()}
}
function showStudyOptions(qid){const q=state.quizzes.find(x=>x.id===qid);if(!q)return;if(!Array.isArray(q.questions)||!q.questions.length){toast("Bộ đề chưa có câu hỏi hợp lệ. Hãy sửa hoặc tạo lại bộ đề.");return}const html=`<div class="modal-backdrop" id="studyModal"><div class="modal"><div class="card-head"><h2>Cấu hình học tập</h2><button class="btn ghost small" id="closeModal">✕</button></div><p class="muted">${esc(q.title)} · ${q.questions.length} câu</p><h3>Chia nhỏ đề để học từng phần</h3><div class="pill-row" id="chunkPills">${["all",10,20,30,50].map((v,i)=>`<button class="pill ${i===0?"active":""}" data-chunk="${v}">${i===0?"Cả bộ":v+" câu"}</button>`).join("")}</div><div class="field"><label>Tùy chỉnh số câu / phần</label><input class="input" type="number" id="customChunk" min="1" max="${q.questions.length}" placeholder="Ví dụ: 15"></div><div class="card" style="background:var(--surface2);box-shadow:none"><label class="checkline"><input type="checkbox" id="hideKnown"> Ẩn câu đã thuộc</label><label class="checkline"><input type="checkbox" id="shuffle"> 🎲 Trộn ngẫu nhiên trước khi chia bộ</label><hr style="border:0;border-top:1px dashed var(--line)"><label class="checkline"><input type="checkbox" id="repeatWrong" checked> Lặp lại câu sai trong vòng học</label><div class="field"><label>Thuộc chắc sau</label><div class="pill-row" id="masteryPills">${[1,2,3].map(n=>`<button class="pill ${n===2?"active":""}" data-mastery="${n}">${n} lần đúng</button>`).join("")}</div></div></div><div class="form-grid"><label class="checkline"><input type="checkbox" id="shuffleQ"> Đảo thứ tự câu hỏi</label><label class="checkline"><input type="checkbox" id="shuffleA" checked> Đảo đáp án A/B/C/D</label></div><label class="checkline"><input type="checkbox" id="autoExplain" checked> Tự hiện giải thích dễ hiểu</label><label class="checkline"><input type="checkbox" id="autoNext" checked> Tự chuyển câu sau 2 giây khi đúng</label><button class="btn" style="width:100%;margin-top:10px" id="beginStudy">Bắt đầu ngay (${q.questions.length} câu)</button></div></div>`;document.body.insertAdjacentHTML("beforeend",html);let chunk="all",mastery=2;$$("[data-chunk]").forEach(b=>b.onclick=()=>{chunk=b.dataset.chunk;$$("[data-chunk]").forEach(x=>x.classList.toggle("active",x===b));});$$("[data-mastery]").forEach(b=>b.onclick=()=>{mastery=Number(b.dataset.mastery);$$("[data-mastery]").forEach(x=>x.classList.toggle("active",x===b))});$("#closeModal").onclick=()=>$("#studyModal").remove();$("#beginStudy").onclick=()=>{let c=$("#customChunk").value?Number($("#customChunk").value):(chunk==="all"?q.questions.length:Number(chunk));if(!Number.isFinite(c)||c<1){toast("Số câu mỗi phần không hợp lệ");return}$("#studyModal").remove();startQuiz(qid,{chunk:c,hideKnown:$("#hideKnown").checked,shuffle:$("#shuffle").checked||$("#shuffleQ").checked,shuffleAnswers:$("#shuffleA").checked,mastery,repeatWrong:$("#repeatWrong").checked,autoExplain:$("#autoExplain").checked,autoNext:$("#autoNext").checked})}}
function answerQuestion(n){
  if(!session)return;
  const q=session.questions[session.index];
  if(session.answers[q.id]!==undefined)return;
  session.answers[q.id]=n;
  const p=state.progress[q.id]||{streak:0,correct:0,wrong:0};
  if(n===q.correct){p.correct++;p.streak++}
  else{p.wrong++;p.streak=0;state.wrong=state.wrong.filter(x=>x.id!==q.id);state.wrong.push({id:q.id,text:q.text,answer:q.options[q.correct],explanation:q.explanation,quizTitle:activeQuiz.title})}
  state.progress[q.id]=p;save();render();
  if(n===q.correct && session.opts.autoNext){
    clearTimeout(window.__quizAutoNext);
    window.__quizAutoNext=setTimeout(()=>{if(session && session.questions[session.index]?.id===q.id)nextQuestion()},2000);
  }
}
function showFeedback(){
  if(!session)return;
  const q=session.questions[session.index],n=session.answers[q.id];
  if(n===undefined)return;
  const good=n===q.correct;
  $("#feedback").innerHTML=`<div class="feedback ${good?"good":"bad"}"><b>${good?"✓ Chính xác!":"Chưa chính xác."}</b><br>${good?"Bạn đã chọn đúng đáp án.":`Đáp án đúng: ${"ABCD"[q.correct]}. ${esc(q.options[q.correct])}`}<br>${session.opts.autoExplain!==false?esc(q.explanation||"Hãy xem lại kiến thức liên quan."): ""}</div>`;
  $$(".answer").forEach((b,i)=>{if(i===q.correct)b.classList.add("correct");else if(i===n)b.classList.add("wrong")});
}
function nextQuestion(){
  if(!session)return;
  clearTimeout(window.__quizAutoNext);
  const q=session.questions[session.index];
  if(session.answers[q.id]===undefined){toast("Hãy chọn một đáp án trước");return}
  if(session.index<session.questions.length-1){session.index++;render()}
  else{clearTimeout(window.__quizAutoNext);$("#app").innerHTML=finishStudy();bindPage()}
}
function saveQuiz(){const title=$("#quizTitle").value.trim();if(!title){toast("Hãy nhập tên bộ đề");return}const questions=$$(".question-edit").map(el=>({id:id(),text:el.querySelector(".qtext").value.trim(),options:$$(".opt",el).map(x=>x.value.trim()),correct:Number(el.querySelector(".correct").value),topic:el.querySelector(".topic").value,explanation:el.querySelector(".explanation").value})).filter(q=>q.text&&q.options.every(Boolean));if(!questions.length){toast("Hãy nhập ít nhất một câu hỏi đủ 4 đáp án");return}state.quizzes.push({id:id(),title,subject:$("#quizSubject").value,description:$("#quizDescription").value,questions});save();toast("Đã lưu bộ đề");navigate("library")}
function editQuiz(qid){const q=state.quizzes.find(x=>x.id===qid);if(!q)return;state.quizzes=state.quizzes.filter(x=>x.id!==qid);navigate("create");$("#quizTitle").value=q.title;$("#quizSubject").value=q.subject||"";$("#quizDescription").value=q.description||"";$("#questionEditor").innerHTML="";q.questions.forEach(x=>addQuestionEditor(x))}
async function bindDocumentUpload(){
  const input=$("#docFile"), drop=$("#documentDrop");
  const readFile=async f=>{
    if(!f)return;
    if(f.size>20*1024*1024){toast("Tệp quá lớn. Vui lòng chọn tệp dưới 20 MB.");return}
    $("#fileStatus").textContent=`Đang đọc ${f.name}...`;
    try{
      let text="";const ext=f.name.split(".").pop().toLowerCase();
      if(ext==="txt") text=await f.text();
      else if(ext==="pdf"){
        if(!window.pdfjsLib)throw Error("Không tải được bộ đọc PDF. Hãy tải lại trang.");
        pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
        for(let i=1;i<=pdf.numPages;i++){const p=await pdf.getPage(i),c=await p.getTextContent();text+=`\n[Trang ${i}]\n`+c.items.map(x=>x.str).join(" ")}
      }else if(ext==="docx"){
        if(!window.mammoth)throw Error("Không tải được bộ đọc Word.");
        const r=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});text=r.value;
      }else if(ext==="pptx"){
        if(!window.JSZip)throw Error("Không tải được bộ đọc PowerPoint.");
        const zip=await JSZip.loadAsync(await f.arrayBuffer());
        const slides=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));
        for(const name of slides){const xml=await zip.files[name].async("text");const doc=new DOMParser().parseFromString(xml,"text/xml");text+=`\n[${name}]\n`+[...doc.getElementsByTagName("a:t")].map(x=>x.textContent).join(" ")}
      }else if(["png","jpg","jpeg"].includes(ext)){
        const result=await Tesseract.recognize(f,"vie+eng");text=result.data.text;
      }else throw Error("Định dạng chưa được hỗ trợ.");
      if(!text.trim())throw Error("Không trích xuất được văn bản. Nếu đây là PDF scan, hãy thử tải ảnh rõ nét hoặc dùng OCR.");
      $("#docText").value=text;$("#fileStatus").innerHTML=`<b>✓ ${esc(f.name)}</b><span>${text.length.toLocaleString("vi-VN")} ký tự đã trích xuất</span>`;
      if(!$("#docTitle").value)$("#docTitle").value=f.name.replace(/\.[^.]+$/,"");
    }catch(e){$("#fileStatus").textContent="Không thể đọc tài liệu: "+e.message;toast("Đọc tài liệu thất bại")}
  };
  input.onchange=()=>readFile(input.files[0]);
  if(drop){
    ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("dragover")}));
    ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("dragover")}));
    drop.addEventListener("drop",e=>readFile(e.dataTransfer.files[0]));
  }
}
async function generateFromDocument(){const text=$("#docText").value.trim();if(text.length<100){toast("Vui lòng tải tài liệu hoặc nhập ít nhất 100 ký tự");return}const btn=$("#generateDoc");btn.disabled=true;btn.textContent="AI đang tạo câu hỏi...";try{const data=await callAI({task:"generate_quiz",content:text,title:$("#docTitle").value||"Đề từ tài liệu",subject:$("#docSubject").value,count:Number($("#docCount").value),difficulty:$("#docDifficulty").value,type:$("#docType").value,explanations:$("#docExplain").checked});if(!Array.isArray(data.questions)||!data.questions.length)throw Error(data.error||"AI không trả về danh sách câu hỏi hợp lệ");const valid=data.questions.map(q=>({...q,id:id(),text:String(q.text||q.question||"").trim(),options:Array.isArray(q.options)?q.options.map(String):[],correct:Number(q.correct),explanation:String(q.explanation||""),topic:String(q.topic||"")})).filter(q=>q.text&&q.options.length===4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);if(!valid.length)throw Error("AI trả về dữ liệu không đúng định dạng. Hãy thử lại hoặc giảm số câu hỏi.");window.generatedQuiz={id:id(),title:$("#docTitle").value||"Đề từ tài liệu",subject:$("#docSubject").value||"Tài liệu",questions:valid};$("#generatedQuestions").innerHTML=window.generatedQuiz.questions.map((q,i)=>`<div class="review-item"><b>${i+1}. ${esc(q.text)}</b><p>${(q.options||[]).map((o,j)=>`${"ABCD"[j]}. ${esc(o)}`).join("<br>")}</p><small class="muted">Đáp án: ${"ABCD"[q.correct]} · ${esc(q.explanation||"")}</small></div>`).join("");$("#generatedWrap").classList.remove("hidden");$("#saveGenerated").onclick=()=>{state.quizzes.push(window.generatedQuiz);save();toast("Đã lưu bộ đề vào thư viện");navigate("library")}}catch(e){toast(e.message||"Không thể tạo đề. Kiểm tra cấu hình AI trên Netlify.");}finally{btn.disabled=false;btn.textContent="✧ Tạo đề bằng AI"}}
function renderChat(){const area=$("#chatMessages");if(!area)return;let chat=state.chats.find(x=>x.id===chatId);if(!chat){chat={id:chatId||id(),messages:[{role:"assistant",content:"Xin chào! Mình là AI gia sư của bạn. Bạn đang muốn học hoặc tìm hiểu điều gì hôm nay?"}]};chatId=chat.id;state.chats.push(chat);save()}area.innerHTML=chat.messages.map(m=>`<div class="bubble ${m.role==="user"?"user":"ai"}">${esc(m.content)}</div>`).join("");area.scrollTop=area.scrollHeight}
async function sendChat(){const input=$("#chatInput"),msg=input.value.trim();if(!msg)return;let chat=state.chats.find(x=>x.id===chatId);if(!chat){renderChat();chat=state.chats.find(x=>x.id===chatId)}chat.messages.push({role:"user",content:msg});input.value="";save();renderChat();const wait=document.createElement("div");wait.className="bubble ai";wait.textContent="AI đang suy nghĩ...";$("#chatMessages").appendChild(wait);try{const data=await callAI({task:"chat",messages:chat.messages.slice(-16)});wait.textContent=data.reply||"Mình chưa tạo được câu trả lời.";chat.messages.push({role:"assistant",content:wait.textContent});save()}catch(e){wait.textContent="Chưa kết nối được AI. Hãy kiểm tra API key và cấu hình Netlify Functions. Chi tiết: "+e.message}$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight}
async function callAI(payload){
  let r;
  try{r=await fetch("/.netlify/functions/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)})}
  catch(e){throw Error("Không kết nối được Netlify Function. Hãy kiểm tra đã deploy thư mục netlify/functions bằng Git/Netlify CLI chưa.")}
  const raw=await r.text();let data={};
  try{data=JSON.parse(raw)}catch{throw Error(`Máy chủ AI trả về nội dung không hợp lệ (HTTP ${r.status}). Có thể Function chưa được deploy. Hãy deploy lại từ GitHub/Netlify CLI.`)}
  if(!r.ok)throw Error(data.error||`AI request lỗi HTTP ${r.status}`);
  return data;
}
async function checkAIConnection(){
  const box=$("#aiStatus");if(!box)return;
  box.textContent="Đang kiểm tra kết nối AI...";
  try{
    const r=await fetch("/.netlify/functions/ai",{method:"GET"});
    const d=await r.json();
    box.textContent=d.configured?"✓ Đã tìm thấy cấu hình AI. Có thể thử tạo đề.":"⚠ "+(d.message||"Chưa cấu hình AI_API_KEY trong Netlify.");
  }catch(e){box.textContent="✕ Không tìm thấy Netlify Function. Hãy deploy bằng GitHub hoặc Netlify CLI; tải thư mục HTML thủ công sẽ không triển khai Functions."}
}
function editProfile(){
  const current=state.profileName||"";
  document.body.insertAdjacentHTML("beforeend",`<div class="modal-backdrop" id="nameModal"><div class="modal"><div class="card-head"><h2>Thông tin học viên</h2><button class="btn ghost small" id="closeName">✕</button></div><div class="field"><label>Tên hiển thị</label><input class="input" id="profileNameInput" maxlength="40" value="${esc(current)}" placeholder="Nhập tên của bạn"></div><button class="btn" id="saveName" style="width:100%">Lưu thay đổi</button></div></div>`);
  $("#closeName").onclick=()=>$("#nameModal").remove();
  $("#saveName").onclick=()=>{const name=$("#profileNameInput").value.trim();if(!name){toast("Vui lòng nhập tên");return}state.profileName=name;save();$("#nameModal").remove();render();toast("Đã cập nhật tên")};
}
function removeNetlifyBadge(){
  const scan=()=>{
    document.querySelectorAll("body *").forEach(el=>{
      if(el.children.length>3)return;
      const txt=(el.textContent||"").trim().toLowerCase();
      if(txt==="powered by netlify" || txt==="powered by netlify ↗"){
        let target=el;
        for(let i=0;i<3 && target.parentElement && target.parentElement!==document.body;i++){
          const st=getComputedStyle(target.parentElement);
          if(st.position==="fixed" || st.position==="absolute"){target=target.parentElement;break}
          target=target.parentElement;
        }
        target.remove();
      }
    });
  };
  scan();
  new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
}
function ensureProfile(){
  if(!state.profileName){
    document.body.insertAdjacentHTML("beforeend",`<div class="modal-backdrop" id="nameModal"><div class="modal"><div class="stat-icon" style="width:48px;height:48px;font-size:24px;margin-bottom:15px">✦</div><h2>Chào mừng đến với không gian học tập!</h2><p class="muted">Nhập tên của bạn để cá nhân hóa website.</p><div class="field"><label>Tên của bạn</label><input class="input" id="profileNameInput" maxlength="40" placeholder="Ví dụ: Minh Anh"></div><button class="btn" id="saveName" style="width:100%">Bắt đầu học</button></div></div>`);
    $("#saveName").onclick=()=>{const name=$("#profileNameInput").value.trim();if(!name){toast("Vui lòng nhập tên");return}state.profileName=name;save();$("#nameModal").remove();render()};
  }
}
ensureProfile();
render();