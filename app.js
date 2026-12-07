const CONFIG={SCRIPT_URL:"https://script.google.com/macros/s/AKfycby6uR1iF0qY_UT8HHgQF7oQW-adYp-BDLTzFXdHvcz8XDTF_UgBACM4Mab32RbfWfJISw/exec",DURATION:3600};
const SECS=[["Scenario",SCEN.length],["MCQ",MCQ.length],["Coding",CODE.length]];
const $=id=>document.getElementById(id);
let S=JSON.parse(localStorage.getItem("sfa")||"null"),sec=0,idx=0,tick,sending=false;
const key=(s,i)=>"abc"[s]+i;
const save=()=>localStorage.setItem("sfa",JSON.stringify(S));
const left=()=>Math.max(0,CONFIG.DURATION-Math.floor((Date.now()-S.start)/1000));

$("startBtn").onclick=()=>{
  const u={name:$("name").value.trim(),email:$("email").value.trim(),sid:$("sid").value.trim()};
  if(!u.name||!/^\S+@\S+\.\S+$/.test(u.email)||!u.sid)return $("err").textContent="Enter a valid name, email and student ID.";
  S={user:u,start:Date.now(),ans:{},tabs:0,done:false};save();begin();
};
function begin(){
  if(S.done)return finish("Your submission was already recorded.");
  $("start").hidden=true;$("test").hidden=false;$("who").textContent=S.user.name;
  $("tabs").innerHTML="";SECS.forEach(([n,c],i)=>{const b=document.createElement("button");b.textContent=`${n} (${c})`;b.onclick=()=>go(i,0);b.id="t"+i;$("tabs").append(b)});
  go(0,0);clearInterval(tick);tick=setInterval(clock,1000);clock();
}
function clock(){const l=left();$("timer").textContent=String(Math.floor(l/60)).padStart(2,"0")+":"+String(l%60).padStart(2,"0");
  $("timer").classList.toggle("low",l<300);if(l<=0){clearInterval(tick);submit(true)}}
function go(s,i){sec=s;idx=i;render()}
function render(){
  const n=SECS[sec][1],k=key(sec,idx),v=S.ans[k]||"";
  SECS.forEach((_,i)=>$("t"+i).classList.toggle("on",i==sec));
  $("qmeta").textContent=`${SECS[sec][0]} · Question ${idx+1} of ${n}`;
  $("qtext").textContent=sec==0?SCEN[idx]:sec==1?MCQ[idx][0]:CODE[idx];
  const body=$("qbody");body.innerHTML="";
  if(sec==1){MCQ[idx][1].forEach((o,j)=>{const l=document.createElement("label");l.className="opt"+(v==="ABCD"[j]?" sel":"");
    l.innerHTML=`<input type="radio" name="m" ${v==="ABCD"[j]?"checked":""}><span></span>`;l.lastChild.textContent=o;
    l.onclick=()=>{S.ans[k]="ABCD"[j];save();render()};body.append(l)})}
  else{const t=document.createElement("textarea");t.value=v;t.className=sec==2?"code":"";t.spellcheck=false;
    t.placeholder=sec==2?"// Write your Apex code here":"Type your answer…";
    t.oninput=()=>{S.ans[k]=t.value;save();paint()};
    t.onkeydown=e=>{if(sec==2&&e.key=="Tab"){e.preventDefault();const p=t.selectionStart;t.setRangeText("    ",p,t.selectionEnd,"end");t.oninput()}};body.append(t)}
  $("prev").disabled=sec==0&&idx==0;$("next").textContent=(sec==2&&idx==n-1)?"Review":"Next →";paint();
}
function paint(){
  const g=$("grid");g.innerHTML="";let d=0,tot=0;
  SECS.forEach(([_,c],s)=>{for(let i=0;i<c;i++){tot++;if((S.ans[key(s,i)]||"").trim())d++}});
  for(let i=0;i<SECS[sec][1];i++){const b=document.createElement("button");b.textContent=i+1;
    if((S.ans[key(sec,i)]||"").trim())b.classList.add("done");if(i==idx)b.classList.add("cur");b.onclick=()=>go(sec,i);g.append(b)}
  $("prog").textContent=`${d}/${tot} answered`;
}
$("prev").onclick=()=>idx>0?go(sec,idx-1):go(sec-1,SECS[sec-1][1]-1);
$("next").onclick=()=>idx<SECS[sec][1]-1?go(sec,idx+1):sec<2?go(sec+1,0):window.scrollTo(0,0);
$("submitBtn").onclick=()=>{const b=$("submitBtn");if(b.dataset.c)submit(false);else{b.dataset.c=1;b.textContent="Tap again to confirm";setTimeout(()=>{delete b.dataset.c;b.textContent="Submit"},5000)}};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&S&&!S.done&&!$("test").hidden){S.tabs++;save()}});
window.addEventListener("beforeunload",e=>{if(S&&!S.done&&!$("test").hidden){e.preventDefault();e.returnValue=""}});

async function submit(auto){
  if(sending)return;sending=true;
  const p={...S.user,startedAt:new Date(S.start).toISOString(),submittedAt:new Date().toISOString(),
    secondsUsed:Math.min(CONFIG.DURATION,Math.floor((Date.now()-S.start)/1000)),autoSubmitted:auto,tabSwitches:S.tabs,
    scenario:SCEN.map((_,i)=>S.ans[key(0,i)]||""),mcq:MCQ.map((_,i)=>S.ans[key(1,i)]||""),coding:CODE.map((_,i)=>S.ans[key(2,i)]||"")};
  try{
    const r=await fetch(CONFIG.SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(p)});
    const j=await r.json();if(!j.ok)throw new Error(j.error);
    S.done=true;save();clearInterval(tick);finish(auto?"Time is up — your answers were submitted automatically.":"Your answers have been recorded. You may close this page.");
  }catch(e){sending=false;$("test").hidden=true;$("done").hidden=false;$("doneTitle").textContent="Submission failed";
    $("doneMsg").textContent="Your answers are saved on this device. Check your connection and retry.";$("retry").hidden=false;$("retry").onclick=()=>submit(auto)}
}
function finish(m){$("start").hidden=$("test").hidden=true;$("done").hidden=false;$("doneTitle").textContent="Submitted ✔";$("doneMsg").textContent=m;$("retry").hidden=true}
if(S)begin();