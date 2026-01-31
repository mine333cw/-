const KEY = "tx_mock_v1";

const yen = (n) => (Number(n)||0).toLocaleString("ja-JP");
const nowMonth = () => {
  const d = new Date();
  const m = String(d.getMonth()+1).padStart(2,"0");
  return `${d.getFullYear()}-${m}`;
};

function load(){
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function save(arr){
  localStorage.setItem(KEY, JSON.stringify(arr));
}

function calcCommission(revenue, rate){
  const r = Number(revenue)||0;
  const p = Number(rate)||0;
  return Math.round(r * (p/100));
}

function groupSum(arr, keyFn, valueFn){
  const map = new Map();
  for (const x of arr){
    const k = keyFn(x) || "(未設定)";
    const v = valueFn(x);
    map.set(k, (map.get(k)||0) + v);
  }
  return Array.from(map.entries()).sort((a,b)=>b[1]-a[1]);
}

function render(){
  const all = load();
  const filterMonth = document.getElementById("filterMonth").value;
  const tx = filterMonth ? all.filter(x=>x.month===filterMonth) : all;

  // 明細
  const body = document.getElementById("txBody");
  body.innerHTML = "";
  for (const row of tx){
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.month}</td>
      <td>${escapeHtml(row.client)}</td>
      <td>${escapeHtml(row.project)}</td>
      <td>${escapeHtml(row.owner)}</td>
      <td class="num">¥${yen(row.revenue)}</td>
      <td>${escapeHtml(row.referrer || "-")}</td>
      <td class="num">¥${yen(row.commission)}</td>
      <td><button class="ghost" data-del="${row.id}">削除</button></td>
    `;
    body.appendChild(tr);
  }

  // 削除
  body.querySelectorAll("button[data-del]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const id = btn.getAttribute("data-del");
      const next = load().filter(x=>x.id!==id);
      save(next);
      render();
    });
  });

  // サマリー
  const totalRevenue = tx.reduce((s,x)=>s + (Number(x.revenue)||0), 0);
  const totalCommission = tx.reduce((s,x)=>s + (Number(x.commission)||0), 0);
  const count = tx.length;

  document.getElementById("summary").innerHTML = `
    <div class="kpi"><div>件数</div><b>${count}</b></div>
    <div class="kpi"><div>売上合計</div><b>¥${yen(totalRevenue)}</b></div>
    <div class="kpi"><div>紹介報酬合計</div><b>¥${yen(totalCommission)}</b></div>
    <div class="kpi"><div>粗利イメージ（売上-報酬）</div><b>¥${yen(totalRevenue-totalCommission)}</b></div>
  `;

  // 担当別
  const byOwner = groupSum(tx, x=>x.owner, x=>Number(x.revenue)||0);
  document.getElementById("byOwner").innerHTML = listHtml(byOwner, "¥");

  // 紹介者別（報酬）
  const byRef = groupSum(tx, x=>x.referrer || "(紹介なし)", x=>Number(x.commission)||0);
  document.getElementById("byReferrer").innerHTML = listHtml(byRef, "¥");
}

function listHtml(items, prefix){
  if (!items.length) return `<div class="note">データがありません</div>`;
  return `
    <div class="tableWrap">
      <table>
        <thead><tr><th>項目</th><th class="num">合計</th></tr></thead>
        <tbody>
          ${items.map(([k,v])=>`<tr><td>${escapeHtml(k)}</td><td class="num">${prefix}${yen(v)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function escapeHtml(str){
  return String(str||"").replace(/[&<>"']/g, s=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[s]);
}

// 初期化
document.getElementById("filterMonth").value = nowMonth();

document.getElementById("txForm").addEventListener("submit", (e)=>{
  e.preventDefault();
  const fd = new FormData(e.target);
  const month = fd.get("month");
  const revenue = fd.get("revenue");
  const rate = fd.get("commissionRate");
  const commission = calcCommission(revenue, rate);

  const row = {
    id: crypto.randomUUID(),
    month,
    client: fd.get("client"),
    project: fd.get("project"),
    owner: fd.get("owner"),
    revenue: Number(revenue)||0,
    referrer: fd.get("referrer") || "",
    commissionRate: Number(rate)||0,
    commission
  };

  const all = load();
  all.unshift(row);
  save(all);
  e.target.reset();
  document.querySelector('input[name="month"]').value = nowMonth();
  render();
});

document.getElementById("filterMonth").addEventListener("change", render);

document.getElementById("resetBtn").addEventListener("click", ()=>{
  if (confirm("本当に全データを削除しますか？")) {
    localStorage.removeItem(KEY);
    render();
  }
});

document.getElementById("seedBtn").addEventListener("click", ()=>{
  const month = nowMonth();
  const seed = [
    {client:"ABC商事", project:"LP制作", owner:"山田", revenue:120000, referrer:"佐藤", rate:10},
    {client:"DEF工務店", project:"広告運用", owner:"山田", revenue:90000, referrer:"", rate:0},
    {client:"GHI不動産", project:"資料作成", owner:"鈴木", revenue:60000, referrer:"佐藤", rate:8},
  ].map(x=>({
    id: crypto.randomUUID(),
    month,
    client:x.client, project:x.project, owner:x.owner,
    revenue:x.revenue, referrer:x.referrer,
    commissionRate:x.rate, commission: calcCommission(x.revenue, x.rate)
  }));
  const all = load();
  save([...seed, ...all]);
  render();
});

render();
