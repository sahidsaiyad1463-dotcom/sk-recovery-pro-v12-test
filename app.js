const STORE_KEY="skRecoveryPro_demo_v1";
let records=loadRecords(),activeId=null,reportRecords=[],overdueFilter=null;
const $=id=>document.getElementById(id);
const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const today=()=>new Date().toISOString().slice(0,10);

// Account numbers must contain digits only. Spaces are removed before validation.
function normalizeAccount(value){
 return String(value??"").replace(/\s/g,"");
}
function validAccount(value){
 return /^\d+$/.test(normalizeAccount(value));
}
function accountExists(account,excludeId=null){
 const key=normalizeAccount(account);
 return records.some(r=>r.id!==excludeId&&normalizeAccount(r.account)===key);
}

function loadRecords(){try{return JSON.parse(localStorage.getItem(STORE_KEY)||"[]").map(r=>({...r,overdueCount:r.overdueCount??"",overdueAmount:r.overdueAmount??r.overdue??""}))}catch{return[]}}
function persist(){localStorage.setItem(STORE_KEY,JSON.stringify(records));renderAll()}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function nav(name){document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));$(name+"View").classList.add("active");document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.go===name));if(name==="reports")renderReport()}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{overdueFilter=null;nav(b.dataset.go);if(b.dataset.go==="customers")renderCustomers()}));
document.querySelectorAll('[data-action="new-customer"]').forEach(b=>b.addEventListener("click",()=>openCustomer()));
$("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
$("lockInfo").onclick=()=>toast("Prototype only. Do not enter confidential bank data.");

function renderAll(){renderDashboard();renderCustomers();populateLoanFilters();renderReport()}

function renderDashboard(){
 $("statCustomers").textContent=records.length;
 $("statOutstanding").textContent=money(records.reduce((s,r)=>s+Number(r.outstanding||0),0));
 $("statOverdue").textContent=records.filter(r=>Number(r.overdueCount||0)>0).length;
 $("statPending").textContent=records.reduce((s,r)=>s+[1,2,3].filter(n=>!r.followups?.[n]).length,0);
 const counts={};records.forEach(r=>{const n=Number(r.overdueCount);if(Number.isFinite(n)&&n>0)counts[n]=(counts[n]||0)+1});
 const keys=Object.keys(counts).map(Number).sort((a,b)=>a-b);
 $("overdueCards").innerHTML=keys.length?keys.map(n=>`<button class="bucket-card ${overdueFilter===n?"active":""}" data-overdue="${n}"><b>${counts[n]}</b><span>${n} Overdue</span></button>`).join(""):'<p class="muted">No overdue-count data entered yet.</p>';
 document.querySelectorAll("[data-overdue]").forEach(b=>b.onclick=()=>{overdueFilter=Number(b.dataset.overdue);nav("customers");renderCustomers()});
 const groups={};records.forEach(r=>groups[r.loanType||"Unspecified"]=(groups[r.loanType||"Unspecified"]||0)+1);
 $("loanSummary").innerHTML=Object.keys(groups).length?Object.entries(groups).sort().map(([k,v])=>`<div class="loan-row"><span>${esc(k)}</span><b>${v} customers</b></div>`).join(""):'<p class="muted">No customer records yet.</p>';
}

function renderCustomers(){
 const q=$("customerSearch").value.toLowerCase(),loan=$("loanFilter").value;
 const list=records.filter(r=>(!loan||r.loanType===loan)&&(overdueFilter===null||Number(r.overdueCount)===overdueFilter)&&[r.name,r.account,r.mobile,r.address].join(" ").toLowerCase().includes(q));
 $("activeFilter").textContent=overdueFilter===null?"":`Showing customers with ${overdueFilter} overdue · Clear filter by opening Customers from menu`;
 $("customerList").innerHTML=list.length?list.map(r=>`<article class="customer-card"><div class="customer-card-head"><div><h3>${esc(r.name)}</h3><p>Account: ${esc(r.account)} · Loan: ${esc(r.loanType)}</p></div><b>${money(r.outstanding)}</b></div><div class="customer-meta"><span class="tag">${Number(r.overdueCount||0)} overdue</span><span class="tag">Overdue amount ${money(r.overdueAmount)}</span><span class="tag">Due ${r.dueDate||"—"}</span></div><div class="customer-actions"><button class="secondary-btn" data-detail="${esc(r.id)}">View / Follow-up</button>${r.mobile?`<a class="primary-btn" style="text-align:center;text-decoration:none" href="tel:${encodeURIComponent(r.mobile)}">Call</a>`:""}</div></article>`).join(""):'<div class="empty-state">No matching customers.</div>';
 document.querySelectorAll("[data-detail]").forEach(b=>b.onclick=()=>openDetail(b.dataset.detail));
}

function populateLoanFilters(){const vals=[...new Set(records.map(r=>r.loanType).filter(Boolean))].sort();["loanFilter","reportLoanFilter"].forEach(id=>{const el=$(id),old=el.value;el.innerHTML='<option value="">All loan types</option>'+vals.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("");el.value=vals.includes(old)?old:""})}
$("customerSearch").oninput=renderCustomers;$("loanFilter").onchange=renderCustomers;

function openCustomer(r=null){
 $("customerForm").reset();$("recordId").value=r?.id||"";$("dialogTitle").textContent=r?"Edit customer":"Add customer";
 const map={fLoanType:"loanType",fAccount:"account",fName:"name",fAddress:"address",fMobile:"mobile",fOverdueCount:"overdueCount",fOverdueAmount:"overdueAmount",fInstallment:"installment",fOutstanding:"outstanding",fDueDate:"dueDate",fLoanDate:"loanDate",fAgentName:"agentName",fAgentCode:"agentCode"};
 Object.entries(map).forEach(([id,k])=>$(id).value=r?.[k]??"");$("customerDialog").showModal()
}

$("closeDialog").onclick=$("cancelDialog").onclick=()=>$("customerDialog").close();

$("customerForm").onsubmit=e=>{
 e.preventDefault();

 const id=$("recordId").value||crypto.randomUUID();
 const old=records.find(r=>r.id===id)||{};
 const account=normalizeAccount($("fAccount").value);

 if(!validAccount(account)){
  toast("Account number must contain digits only.");
  $("fAccount").focus();
  return;
 }

 if(accountExists(account,id)){
  toast("This account number already exists.");
  $("fAccount").focus();
  return;
 }

 const r={
  ...old,id,
  loanType:$("fLoanType").value.trim(),
  account,
  name:$("fName").value.trim(),
  address:$("fAddress").value.trim(),
  mobile:$("fMobile").value.trim(),
  overdueCount:$("fOverdueCount").value,
  overdueAmount:$("fOverdueAmount").value,
  installment:$("fInstallment").value,
  outstanding:$("fOutstanding").value,
  dueDate:$("fDueDate").value,
  loanDate:$("fLoanDate").value,
  agentName:$("fAgentName").value.trim(),
  agentCode:$("fAgentCode").value.trim(),
  followups:old.followups||{},
  payments:old.payments||[]
 };

 if(old.id)records=records.map(x=>x.id===id?r:x);
 else records.push(r);

 $("customerDialog").close();
 persist();
 toast("Customer saved.");
};

function openDetail(id){
 activeId=id;const r=records.find(x=>x.id===id);if(!r)return;$("detailName").textContent=r.name;
 $("detailContent").innerHTML=`<div class="detail-grid">${[["Loan type",r.loanType],["Account",r.account],["Address",r.address],["Mobile",r.mobile],["Loan date",r.loanDate],["Due date",r.dueDate],["Overdue count",r.overdueCount],["Overdue amount",money(r.overdueAmount)],["Installment",money(r.installment)],["Outstanding",money(r.outstanding)],["Agent",r.agentName],["Agent code",r.agentCode]].map(([k,v])=>`<div class="detail-cell"><small>${k}</small><b>${esc(v||"—")}</b></div>`).join("")}</div>`;
 renderHistory(r);$("followDate").value=today();$("paymentDate").value=today();$("detailDialog").showModal()
}

function renderHistory(r){
 $("followupList").innerHTML=[1,2,3].map(n=>{const f=r.followups?.[n];return `<div class="history-item"><b>Follow-up ${n} ${f?"· "+esc(f.date):"· Pending"}</b>${f?`<p>${esc(f.method)} · Promise ${money(f.promise)}</p><p>${esc(f.remarks)}</p>`:""}</div>`}).join("")+(r.followups?.home||[]).map(f=>`<div class="history-item"><b>Home visit · ${esc(f.date)}</b><p>${esc(f.method)} · Promise ${money(f.promise)}</p><p>${esc(f.remarks)}</p></div>`).join("");
 $("paymentHistory").innerHTML='<h4>Payment history</h4>'+((r.payments||[]).map(p=>`<div class="history-item">${esc(p.date)} · <b>${money(p.amount)}</b></div>`).join("")||'<p class="muted tiny">No payments recorded.</p>')
}

$("closeDetail").onclick=()=>$("detailDialog").close();
$("editCustomer").onclick=()=>{const r=records.find(x=>x.id===activeId);$("detailDialog").close();openCustomer(r)};
$("callCustomer").onclick=()=>{const r=records.find(x=>x.id===activeId);if(r?.mobile)location.href="tel:"+r.mobile;else toast("No mobile number entered.")};

$("followupForm").onsubmit=e=>{
 e.preventDefault();const r=records.find(x=>x.id===activeId);if(!r)return;
 const n=$("followNumber").value,f={date:$("followDate").value,method:$("followMethod").value,promise:$("followPromise").value,remarks:$("followRemarks").value};
 if(n==="home"){r.followups.home=r.followups.home||[];r.followups.home.push(f)}else r.followups[n]=f;
 persist();renderHistory(r);$("followupForm").reset();$("followDate").value=today();toast("Follow-up saved.")
};

$("paymentForm").onsubmit=e=>{
 e.preventDefault();const r=records.find(x=>x.id===activeId);if(!r)return;
 const amount=Number($("paymentAmount").value);if(!amount||amount<=0)return;
 r.payments=r.payments||[];r.payments.push({amount,date:$("paymentDate").value});
 r.outstanding=Math.max(0,Number(r.outstanding||0)-amount);
 r.overdueAmount=Math.max(0,Number(r.overdueAmount||0)-amount);
 $("paymentAmount").value="";persist();renderHistory(r);toast("Payment saved and balance reduced.")
};

let pendingRows=[],pendingBatchId=null;
const setProgress=(pct,msg)=>{$("importProgressWrap").hidden=false;$("importProgress").value=pct;$("importProgressText").textContent=msg};
$("sourceFile").onchange=()=>{const f=$("sourceFile").files[0];$("fileStatus").textContent=f?`${f.name} · ${(f.size/1024).toFixed(1)} KB`:"No file selected.";};

$("sourceFile").addEventListener("change",()=>{const f=$("sourceFile").files[0];if(f)prepareImport(f).catch(e=>{console.error(e);toast("Could not read file: "+e.message);setProgress(0,"Import failed")})});

async function prepareImport(file){
 pendingRows=[];pendingBatchId=crypto.randomUUID();setProgress(3,"Reading file…");
 const ext=file.name.toLowerCase().split(".").pop();let parsed=[];

 if(ext==="csv"){
  const rows=parseCSV(await file.text());const headers=(rows.shift()||[]).map(x=>x.trim());
  parsed=rows.map(row=>{const o={};headers.forEach((h,i)=>o[h]=row[i]||"");return mapImported(o)}).filter(r=>r.account&&r.name);
  setProgress(75,"CSV parsed")
 }
 else if(ext==="pdf"){
  if(!window.pdfjsLib)throw Error("PDF.js library did not load. Connect to internet and retry.");
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let text="";
  for(let n=1;n<=pdf.numPages;n++){
   setProgress(5+Math.round(45*n/pdf.numPages),`Reading PDF page ${n}/${pdf.numPages}…`);
   const page=await pdf.getPage(n),content=await page.getTextContent();
   const items=content.items.filter(x=>x.str&&x.str.trim()).map(x=>({str:x.str,x:x.transform[4],y:x.transform[5]})).sort((a,b)=>Math.abs(b.y-a.y)>3?b.y-a.y:a.x-b.x);
   const lines=[];
   for(const it of items){let line=lines.find(l=>Math.abs(l.y-it.y)<=3);if(!line){line={y:it.y,items:[]};lines.push(line)}line.items.push(it)}
   text+=lines.sort((a,b)=>b.y-a.y).map(l=>l.items.sort((a,b)=>a.x-b.x).map(x=>x.str).join(" | ")).join("\n")+"\n";
  }
  if(text.replace(/\s/g,"").length>20)parsed=parseReportText(text);
  if(!parsed.length){
   if(!window.Tesseract)throw Error("PDF text not detected and OCR library unavailable.");
   for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n),vp=page.getViewport({scale:2}),canvas=document.createElement("canvas");
    canvas.width=vp.width;canvas.height=vp.height;
    await page.render({canvasContext:canvas.getContext("2d"),viewport:vp}).promise;
    const result=await Tesseract.recognize(canvas,"eng",{logger:m=>setProgress(50+Math.round((m.progress||0)*40),`OCR PDF page ${n}/${pdf.numPages}…`)});
    parsed.push(...parseReportText(result.data.text));
   }
  }
 }
 else if(["jpg","jpeg","png"].includes(ext)){
  if(!window.Tesseract)throw Error("Tesseract OCR library did not load. Connect to internet and retry.");
  const result=await Tesseract.recognize(file,"eng",{logger:m=>setProgress(Math.round((m.progress||0)*85),`Photo OCR: ${m.status||"working"}…`)});
  parsed=parseReportText(result.data.text)
 }
 else throw Error("Supported files: CSV, PDF, JPG, JPEG, PNG");

 pendingRows=parsed.map(r=>({...r,_status:""}));
 if(!pendingRows.length)throw Error("No recognizable rows found. Use a clear report image or the provided pipe-separated demo report.");
 renderPreview();
 setProgress(100,`Preview ready: ${pendingRows.length} row(s). Nothing saved yet.`);
 $("previewPanel").hidden=false;
}

function mapImported(o){
 return {
  loanType:o.loanType||o.loanCode||"",
  account:o.accountNo||o.account||o.loanAccountNumber||"",
  name:o.name||o.customerName||"",
  address:o.address||"",
  mobile:o.mobile||o.mobileNumber||"",
  overdueCount:o.overdueCount||o.overdue||"",
  overdueAmount:o.overdueAmount||"",
  outstanding:o.outstanding||o.totalOutstanding||"",
  dueDate:o.dueDate||"",
  loanDate:o.loanDate||"",
  installment:o.installment||o.installmentAmount||"",
  agentName:o.agentName||"",
  agentCode:o.agentCode||""
 };
}

function parseReportText(text){
 const result=[];
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim();
  if(!line)continue;

  let parts=line.split(/\s*\|\s*/);
  if(parts.length<7)parts=line.split(/\s{2,}/);

  if(parts.length>=7&&/^\d{2,5}$/.test(parts[0])&&/^[0-9Oo]+$/.test(parts[1])){
   result.push(mapImported({
    loanType:parts[0],
    // OCR correction: letter O/o in an account number is read as zero.
    accountNo:parts[1].replace(/[Oo]/g,"0"),
    name:parts[2],
    mobile:(parts[3]||"").replace(/\D/g,""),
    overdueCount:(parts[4].match(/\d+/)||[])[0]||"",
    overdueAmount:(parts[5]||"").replace(/[₹,\s]/g,""),
    outstanding:(parts[6]||"").replace(/[₹,\s]/g,"")
   }));
   continue;
  }

  const m=line.match(/^(\d{2,5})\s+([0-9Oo]+)\s+(.+?)\s+(9\d{9})\s+(\d+)\s+₹?([\d,]+)\s+₹?([\d,]+)$/i);

  if(m){
   result.push(mapImported({
    loanType:m[1],
    accountNo:m[2].replace(/[Oo]/g,"0"),
    name:m[3],
    mobile:m[4],
    overdueCount:m[5],
    overdueAmount:m[6].replace(/,/g,""),
    outstanding:m[7].replace(/,/g,"")
   }));
  }
 }
 return result;
}

function renderPreview(){
 const seen=new Set(records.map(r=>normalizeAccount(r.account)).filter(validAccount));

 $("previewRows").innerHTML=pendingRows.map((r,i)=>{
  const account=normalizeAccount(r.account);
  const invalid=!validAccount(account);
  const duplicate=!invalid&&(seen.has(account)||pendingRows.slice(0,i).some(x=>normalizeAccount(x.account)===account&&validAccount(x.account)));
  const missingName=!String(r.name||"").trim();
  const problem=invalid?"Invalid account number":duplicate?"Duplicate account":missingName?"Missing customer name":"";
  r._status=problem||"Ready";
  const bad=!!problem;

  return `<tr data-preview="${i}">
   <td><input data-k="loanType" value="${esc(r.loanType)}"></td>
   <td><input data-k="account" inputmode="numeric" pattern="[0-9]*" value="${esc(r.account)}"></td>
   <td><input data-k="name" value="${esc(r.name)}"></td>
   <td><input data-k="mobile" value="${esc(r.mobile)}"></td>
   <td><input data-k="overdueCount" type="number" min="0" value="${esc(r.overdueCount)}"></td>
   <td><input data-k="overdueAmount" value="${esc(r.overdueAmount)}"></td>
   <td><input data-k="outstanding" value="${esc(r.outstanding)}"></td>
   <td class="${bad?"duplicate":"ready"}">${r._status}</td>
  </tr>`;
 }).join("");

 $("previewRows").querySelectorAll("input").forEach(inp=>inp.onchange=()=>{
  const tr=inp.closest("tr"),i=Number(tr.dataset.preview);
  pendingRows[i][inp.dataset.k]=inp.value;
  renderPreview();
 });

 const ready=pendingRows.filter((r,i)=>{
  const account=normalizeAccount(r.account);
  return validAccount(account)&&String(r.name||"").trim()&&!records.some(x=>normalizeAccount(x.account)===account)&&!pendingRows.slice(0,i).some(x=>normalizeAccount(x.account)===account&&validAccount(x.account));
 }).length;

 $("previewSummary").textContent=`${pendingRows.length} row(s) detected · ${ready} eligible · Invalid and duplicate account numbers will be skipped.`;
}

$("confirmImport").onclick=()=>{
 let added=0,skipped=0;
 pendingRows.forEach((r,i)=>{
  const account=normalizeAccount(r.account);
  if(!validAccount(account)||!String(r.name||"").trim()){
   skipped++;
   return;
  }
  if(records.some(x=>normalizeAccount(x.account)===account)||pendingRows.slice(0,i).some(x=>normalizeAccount(x.account)===account&&validAccount(x.account))){
   skipped++;
   return;
  }

  records.push({
   ...r,
   account,
   id:crypto.randomUUID(),
   batchId:pendingBatchId,
   isTest:/^TEST/i.test(account),
   followups:{},
   payments:[]
  });
  added++;
 });

 persist();
 toast(`${added} record(s) imported. ${skipped} invalid / duplicate row(s) skipped.`);
 cancelPreview();
 nav("customers");
};

function cancelPreview(){
 $("previewPanel").hidden=true;
 pendingRows=[];
 $("sourceFile").value="";
 $("fileStatus").textContent="No file selected.";
}
$("cancelImport").onclick=cancelPreview;

$("deleteTestData").onclick=()=>{
 if(!confirm("Delete test records only (TEST account numbers / marked test imports)?"))return;
 records=records.filter(r=>!(r.isTest||/^TEST/i.test(String(r.account||""))));
 persist();
 toast("Test records deleted.")
};

$("deleteLastBatch").onclick=()=>{
 const batches=records.filter(r=>r.batchId).map(r=>r.batchId);
 const batch=batches.length?batches[batches.length-1]:null;
 if(!batch){toast("No imported batch found.");return}
 if(!confirm("Delete the most recently imported batch?"))return;
 records=records.filter(r=>r.batchId!==batch);
 persist();
 toast("Last imported batch deleted.")
};

function parseCSV(s){
 const out=[];let row=[],cell="",q=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='"'){if(q&&s[i+1]==='"'){cell+='"';i++}else q=!q}
  else if(c===","&&!q){row.push(cell);cell=""}
  else if((c==="\n"||c==="\r")&&!q){if(c==="\r"&&s[i+1]==="\n")i++;row.push(cell);if(row.some(x=>x.trim()))out.push(row);row=[];cell=""}
  else cell+=c
 }
 row.push(cell);if(row.some(x=>x.trim()))out.push(row);
 return out
}

// Header-only template: enter your own numeric account numbers in the CSV.
const template="loanType,accountNo,name,address,mobile,overdueCount,overdueAmount,installment,outstanding,dueDate,loanDate,agentName,agentCode\n";
$("downloadTemplate").onclick=()=>download("sk-recovery-v1.2-template.csv",template,"text/csv");

function filteredReport(){
 const loan=$("reportLoanFilter").value,agent=$("reportAgentFilter").value.toLowerCase(),from=$("reportFrom").value,to=$("reportTo").value;
 return records.filter(r=>(!loan||r.loanType===loan)&&(!agent||(r.agentName||"").toLowerCase().includes(agent))&&(!from||!r.dueDate||r.dueDate>=from)&&(!to||!r.dueDate||r.dueDate<=to))
}

function renderReport(){
 reportRecords=filteredReport();
 $("reportSummary").textContent=`${reportRecords.length} customer record(s) · Outstanding ${money(reportRecords.reduce((s,r)=>s+Number(r.outstanding||0),0))}`;
 $("reportRows").innerHTML=reportRecords.length?reportRecords.map(r=>{
  const fs=[1,2,3].map(n=>r.followups?.[n]?`F${n}: ${esc(r.followups[n].date)} ${esc(r.followups[n].remarks||"")}`:`F${n}: —`).concat((r.followups?.home||[]).map(f=>`Visit: ${esc(f.date)} ${esc(f.remarks||"")}`)).join("<br>");
  
  return `<tr>
   <td>${esc(r.account)}</td>
   <td>${esc(r.name)}</td>
   <td>${esc(r.loanType)}</td>
   <td>${esc(r.overdueCount||"—")}</td>
   <td>${money(r.overdueAmount)}</td>
   <td>${money(r.outstanding)}</td>
   <td>${fs}</td>
   <td>${esc(r.agentName||"—")}</td>
  </tr>`;
 }).join(""):'<tr><td colspan="8">No records.</td></tr>';
}

function download(filename,content,type="text/plain"){
 const blob=new Blob([content],{type});
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;
 a.download=filename;
 document.body.appendChild(a);
 a.click();
 a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

$("applyReport").onclick=renderReport;
$("reportLoanFilter").onchange=renderReport;
$("reportAgentFilter").oninput=renderReport;
$("reportFrom").onchange=renderReport;
$("reportTo").onchange=renderReport;

$("exportCsv").onclick=()=>{
 const headers=["Account","Customer","Loan","Overdue Count","Overdue Amount","Outstanding","Follow-ups / Home Visits","Agent"];
 const rows=reportRecords.map(r=>{
  const follow=[1,2,3].map(n=>{
   const f=r.followups?.[n];
   return f?`F${n}: ${f.date||""} ${f.remarks||""}`:`F${n}: Pending`;
  }).concat((r.followups?.home||[]).map(f=>`Visit: ${f.date||""} ${f.remarks||""}`)).join(" | ");
  return [r.account,r.name,r.loanType,r.overdueCount,r.overdueAmount,r.outstanding,follow,r.agentName];
 });
 const csv=[headers,...rows].map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");
 download("sk-recovery-report.csv","\uFEFF"+csv,"text/csv;charset=utf-8");
};

$("printReport").onclick=()=>window.print();

$("exportBackup").onclick=()=>{
 download("sk-recovery-backup.json",JSON.stringify(records,null,2),"application/json");
 toast("Backup downloaded.");
};

$("deleteAll").onclick=()=>{
 if(!confirm("Delete ALL customer records from this browser? This cannot be undone. Export a backup first if needed."))return;
 records=[];
 persist();
 toast("All records deleted.");
};

renderAll();
