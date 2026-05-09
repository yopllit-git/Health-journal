import { useState, useEffect, useCallback, useMemo } from "react";

// ─── Firebase REST API (no SDK needed) ───────────────────────────────────────
// Uses Firebase Realtime Database REST API directly via fetch
const FB_BASE = "https://headache-tracker-b14f3-default-rtdb.asia-southeast1.firebasedatabase.app";

async function fbLoad(path) {
  try {
    const res = await fetch(`${FB_BASE}/${path}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data;  // null if not found
  } catch (e) {
    console.error("fbLoad error", path, e);
    return null;
  }
}

async function fbSave(path, data) {
  try {
    const res = await fetch(`${FB_BASE}/${path}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    console.error("fbSave error", path, e);
  }
}

const PATHS = {
  headache: "records/headache",
  eye:      "records/eye",
  mood:     "records/mood",
  stress:   "records/stress",
  cycle:    "records/cycle",
  lang:     "settings/lang",
};

// Load ALL data in one single request
async function fbLoadAll() {
  try {
    const res = await fetch(`${FB_BASE}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return {
      headache: data?.records?.headache || {},
      eye:      data?.records?.eye      || {},
      mood:     data?.records?.mood     || {},
      stress:   data?.records?.stress   || {},
      cycle:    data?.records?.cycle    || {},
      lang:     data?.settings?.lang    || null,
    };
  } catch (e) {
    console.error("fbLoadAll error", e);
    return { headache:{}, eye:{}, mood:{}, stress:{}, cycle:{}, lang:null };
  }
}

// ─── i18n ─────────────────────────────────────────────────────────────────────
const T = {
  zh: {
    appTitle:      "🌿 健康日記",
    calTab:        "月曆",
    dashTab:       "統計",
    calendarTitle: "🌿 健康日記",
    dashTitle:     "🌿 統計分析",
    thisMonth:     (n) => `本月 ${n} 次`,
    noRecord:      "這個月還沒有記錄",
    noRecordHint:  "點下方 ＋ 新增記錄",
    filterAll:     "全部顯示",
    filterH:       "僅頭痛",
    filterE:       "僅乾眼",
    filterM:       "僅心情",
    filterS:       "僅壓力",
    filterC:       "僅週期",
    pickerTitle:   "今天要記錄什麼？",
    pickerH:       "頭痛記錄",
    pickerHSub:    "疼痛 · 症狀",
    pickerE:       "乾眼記錄",
    pickerESub:    "不適程度 · 症狀",
    pickerM:       "心情記錄",
    pickerMSub:    "今天感覺如何？",
    pickerS:       "壓力記錄",
    pickerSSub:    "今天壓力怎樣？",
    pickerC:       "🌸 月經週期記錄",
    pickerCSub:    "今天是週期哪個階段？",
    cancel:        "取消",
    hFormNew:      "🤕 新增頭痛",
    hFormDetail:   "🤕 頭痛記錄",
    eFormNew:      "👁️ 新增乾眼",
    eFormDetail:   "👁️ 乾眼記錄",
    noHeadache:    "✅ 今天沒有頭痛",
    noHeadacheOn:  "✅ 已記錄：今天無頭痛",
    painLabel:     (n) => n === -1 ? "今天無頭痛 ✅" : n > 0 ? `疼痛指數 — ${n} / 10` : "疼痛指數 （必填）",
    eyeLabel:      (n) => n > 0 ? `不適程度 — ${n} / 10` : "不適程度 （必填）",
    eyeMin:        "輕微不適",
    eyeMax:        "極度乾澀",
    stressLabel:   "壓力程度",
    startTime:     "發作時間",
    recTime:       "記錄時間",
    duration:      "持續（小時）",
    durationPH:    "例：2.5",
    cycleLabel:    "生理週期",
    sympLabel:     "伴隨症狀",
    eyeSympLabel:  "症狀",
    notesLabel:    "備註",
    notesPH:       "其他備註、可能誘因…",
    eyeNotesPH:    "環境、用眼時間、點眼藥水…",
    save:          "儲存記錄 ✓",
    update:        "更新記錄 ✓",
    deleteBtn:     "刪除這筆記錄",
    switchToEye:   "👁️ 也有乾眼記錄，點此查看",
    switchToH:     "🤕 也有頭痛記錄，點此查看",
    switchToM:     "😊 也有心情記錄，點此查看",
    switchToS:     "😤 也有壓力記錄，點此查看",
    switchToC:     "🌸 也有週期記錄，點此查看",
    cFormNew:      "🌸 新增週期記錄",
    cFormDetail:   "🌸 週期記錄",
    cyclePickLabel:"今天是哪個階段？",
    totalC:        "週期記錄總數",
    cycleDist:     "週期分佈（近90天）",
    cyclePhases: [
      { id:"period",    label:"生理期", emoji:"🌸", color:"#d64d6a", desc:"月經來了" },
      { id:"ovulation", label:"排卵期", emoji:"🌕", color:"#c47d10", desc:"約第14天" },
    ],
    sFormNew:      "😤 新增壓力",
    sFormDetail:   "😤 壓力記錄",
    stressPickLabel: "今天的壓力程度",
    totalS:        "壓力記錄總數",
    stressDist:    "壓力分佈（近90天）",
    mFormNew:      "😊 新增心情",
    mFormDetail:   "😊 心情記錄",
    moodLabel:     "今天的心情",
    moodNotesLabel:"心情備註",
    moodNotesPH:   "今天發生了什麼…",
    totalM:        "心情記錄總數",
    moodDist:      "心情分佈（近90天）",
    noStats:       "還沒有任何記錄",
    noStatsHint:   "開始記錄後這裡會顯示統計",
    streak:        (n) => `連續 ${n} 天無頭痛！`,
    streakSub:     "繼續保持 💪",
    overview:      "總覽",
    totalH:        "頭痛記錄總數",
    totalE:        "乾眼記錄總數",
    avgHP:         "平均頭痛指數",
    avgEL:         "平均乾眼程度",
    trend6:        "近6個月趨勢",
    dowDist:       "頭痛星期分佈",
    stressCorr:    "壓力程度關聯（近90天）",
    hSymp:         "頭痛伴隨症狀（近90天）",
    cycleCorr:     "生理週期關聯（近90天）",
    eyeSymp:       "乾眼症狀（近90天）",
    recentRec:     "最近記錄",
    exportBtn:     "📥 匯出全部資料為 CSV",
    exportTop:     "📥 匯出 CSV",
    exported:      "✓ 已匯出！",
    exportNote:    "含 BOM，Excel / Google Sheets 直接開啟",
    legendMild:    "輕微",
    legendMod:     "中度",
    legendSev:     "劇烈",
    loading:       "載入中…",
    weekdays:      ["日","一","二","三","四","五","六"],
    months:        ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"],
    yearMonth:     (y,m,arr) => `${y}年 ${arr[m]}`,
    formatDate:    (y,m,d) => `${y}年${m}月${d}日`,
    hrs:           "小時",
    stress:        "壓力",
    hSymps: [
      { id:"shoulder", label:"肩膀痛", emoji:"💆" },
      { id:"neck",     label:"脖子痛", emoji:"🦒" },
      { id:"nausea",   label:"噁心",   emoji:"🌀" },
      { id:"light",    label:"畏光",   emoji:"☀️" },
      { id:"sound",    label:"怕吵",   emoji:"🔇" },
      { id:"dry_eyes", label:"眼睛乾", emoji:"👁️" },
    ],
    stressLevels: [
      { id:"low",      label:"低",   emoji:"😌", color:"#91c98a" },
      { id:"medium",   label:"中",   emoji:"😐", color:"#f0a830" },
      { id:"high",     label:"高",   emoji:"😤", color:"#e86030" },
      { id:"very_high",label:"很高", emoji:"🤯", color:"#c02828" },
    ],
    cycle: [
      { id:"period",    label:"生理期", emoji:"🌸", color:"#d64d6a" },
      { id:"ovulation", label:"排卵期", emoji:"🌕", color:"#c47d10" },
      { id:"pms",       label:"PMS",   emoji:"🌧️", color:"#7b5ea7" },
    ],
    eSymps: [
      { id:"burning", label:"灼熱感",  emoji:"🔥" },
      { id:"itchy",   label:"發癢",    emoji:"🫧" },
      { id:"blurry",  label:"視力模糊",emoji:"🌫️" },
      { id:"red",     label:"眼睛紅",  emoji:"🔴" },
      { id:"tired",   label:"眼睛疲勞",emoji:"😴" },
      { id:"light_s", label:"畏光",   emoji:"☀️" },
    ],
    moods: [
      { id:"great",  label:"很好",   emoji:"😄", color:"#7cc45a" },
      { id:"good",   label:"還好",   emoji:"🙂", color:"#52aee0" },
      { id:"ok",     label:"普通",   emoji:"😐", color:"#a98bd4" },
      { id:"low",    label:"不太好", emoji:"😔", color:"#e0874a" },
      { id:"bad",    label:"很差",   emoji:"😞", color:"#d45a72" },
    ],
  },
  en: {
    appTitle:      "🌿 Health Journal",
    calTab:        "Calendar",
    dashTab:       "Stats",
    calendarTitle: "🌿 Health Journal",
    dashTitle:     "🌿 Analytics",
    thisMonth:     (n) => `${n} this month`,
    noRecord:      "No records this month",
    noRecordHint:  "Tap ＋ below to add a record",
    filterAll:     "Show all",
    filterH:       "Headache only",
    filterE:       "Dry eye only",
    filterM:       "Mood only",
    filterS:       "Stress only",
    filterC:       "Cycle only",
    pickerTitle:   "What would you like to log?",
    pickerH:       "Headache",
    pickerHSub:    "Pain · Symptoms",
    pickerE:       "Dry Eye",
    pickerESub:    "Discomfort level · Symptoms",
    pickerM:       "Mood",
    pickerMSub:    "How are you feeling today?",
    pickerS:       "Stress",
    pickerSSub:    "How stressed are you today?",
    pickerC:       "🌸 Cycle Tracker",
    pickerCSub:    "What phase are you in today?",
    cancel:        "Cancel",
    hFormNew:      "🤕 New Headache",
    hFormDetail:   "🤕 Headache Record",
    eFormNew:      "👁️ New Dry Eye",
    eFormDetail:   "👁️ Dry Eye Record",
    noHeadache:    "✅ No headache today",
    noHeadacheOn:  "✅ Logged: headache-free today",
    painLabel:     (n) => n === -1 ? "No Headache ✅" : n > 0 ? `Pain Level — ${n} / 10` : "Pain Level (required)",
    eyeLabel:      (n) => n > 0 ? `Discomfort — ${n} / 10` : "Discomfort (required)",
    eyeMin:        "Mild",
    eyeMax:        "Severe",
    stressLabel:   "Stress Level",
    startTime:     "Start Time",
    recTime:       "Time",
    duration:      "Duration (hours)",
    durationPH:    "e.g. 2.5",
    cycleLabel:    "Menstrual Cycle",
    sympLabel:     "Symptoms",
    eyeSympLabel:  "Symptoms",
    notesLabel:    "Notes",
    notesPH:       "Notes, possible triggers…",
    eyeNotesPH:    "Environment, screen time, eye drops…",
    save:          "Save ✓",
    update:        "Update ✓",
    deleteBtn:     "Delete this record",
    switchToEye:   "👁️ Also has dry eye record — tap to view",
    switchToH:     "🤕 Also has headache record — tap to view",
    switchToM:     "😊 Also has mood record — tap to view",
    switchToS:     "😤 Also has stress record — tap to view",
    switchToC:     "🌸 Also has cycle record — tap to view",
    cFormNew:      "🌸 Log Cycle",
    cFormDetail:   "🌸 Cycle Record",
    cyclePickLabel:"What phase are you in today?",
    totalC:        "Cycle Logs",
    cycleDist:     "Cycle Distribution (last 90d)",
    cyclePhases: [
      { id:"period",    label:"Period",    emoji:"🌸", color:"#d64d6a", desc:"Menstruation" },
      { id:"ovulation", label:"Ovulation", emoji:"🌕", color:"#c47d10", desc:"~Day 14" },
    ],
    sFormNew:      "😤 Log Stress",
    sFormDetail:   "😤 Stress Record",
    stressPickLabel: "Today's stress level",
    totalS:        "Total Stress Logs",
    stressDist:    "Stress Distribution (last 90d)",
    mFormNew:      "😊 Log Mood",
    mFormDetail:   "😊 Mood Record",
    moodLabel:     "Today's Mood",
    moodNotesLabel:"Mood Notes",
    moodNotesPH:   "What happened today…",
    totalM:        "Total Mood Logs",
    moodDist:      "Mood Distribution (last 90d)",
    noStats:       "No records yet",
    noStatsHint:   "Stats will appear once you start logging",
    streak:        (n) => `${n} headache-free days!`,
    streakSub:     "Keep it up 💪",
    overview:      "Overview",
    totalH:        "Total Headaches",
    totalE:        "Total Dry Eye Logs",
    avgHP:         "Avg Pain Level",
    avgEL:         "Avg Discomfort",
    trend6:        "6-Month Trend",
    dowDist:       "Headache by Day of Week",
    stressCorr:    "Stress Correlation (last 90d)",
    hSymp:         "Headache Symptoms (last 90d)",
    cycleCorr:     "Cycle Correlation (last 90d)",
    eyeSymp:       "Dry Eye Symptoms (last 90d)",
    recentRec:     "Recent Records",
    exportBtn:     "📥 Export All Data as CSV",
    exportTop:     "📥 Export CSV",
    exported:      "✓ Exported!",
    exportNote:    "UTF-8 BOM included — opens cleanly in Excel / Google Sheets",
    legendMild:    "Mild",
    legendMod:     "Moderate",
    legendSev:     "Severe",
    loading:       "Loading…",
    weekdays:      ["Su","Mo","Tu","We","Th","Fr","Sa"],
    months:        ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
    yearMonth:     (y,m,arr) => `${arr[m]} ${y}`,
    formatDate:    (y,m,d) => `${y}/${String(m).padStart(2,"0")}/${String(d).padStart(2,"0")}`,
    hrs:           "hrs",
    stress:        "Stress",
    hSymps: [
      { id:"shoulder", label:"Shoulder pain", emoji:"💆" },
      { id:"neck",     label:"Neck pain",     emoji:"🦒" },
      { id:"nausea",   label:"Nausea",        emoji:"🌀" },
      { id:"light",    label:"Light sensitive",emoji:"☀️" },
      { id:"sound",    label:"Sound sensitive",emoji:"🔇" },
      { id:"dry_eyes", label:"Dry eyes",      emoji:"👁️" },
    ],
    stressLevels: [
      { id:"low",      label:"Low",     emoji:"😌", color:"#91c98a" },
      { id:"medium",   label:"Medium",  emoji:"😐", color:"#f0a830" },
      { id:"high",     label:"High",    emoji:"😤", color:"#e86030" },
      { id:"very_high",label:"Very high",emoji:"🤯", color:"#c02828" },
    ],
    cycle: [
      { id:"period",    label:"Period",    emoji:"🌸", color:"#d64d6a" },
      { id:"ovulation", label:"Ovulation", emoji:"🌕", color:"#c47d10" },
      { id:"pms",       label:"PMS",       emoji:"🌧️", color:"#7b5ea7" },
    ],
    eSymps: [
      { id:"burning", label:"Burning",   emoji:"🔥" },
      { id:"itchy",   label:"Itchy",     emoji:"🫧" },
      { id:"blurry",  label:"Blurry",    emoji:"🌫️" },
      { id:"red",     label:"Redness",   emoji:"🔴" },
      { id:"tired",   label:"Eye fatigue",emoji:"😴" },
      { id:"light_s", label:"Light sensitive",emoji:"☀️" },
    ],
    moods: [
      { id:"great",  label:"Great",     emoji:"😄", color:"#7cc45a" },
      { id:"good",   label:"Good",      emoji:"🙂", color:"#52aee0" },
      { id:"ok",     label:"Okay",      emoji:"😐", color:"#a98bd4" },
      { id:"low",    label:"Not great", emoji:"😔", color:"#e0874a" },
      { id:"bad",    label:"Bad",       emoji:"😞", color:"#d45a72" },
    ],
  },
};

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:"#fdf8f2", card:"#ffffff", border:"#ead8c8",
  accent:"#d64d6a", eye:"#3a96cc",
  text:"#3a2a1e", muted:"#a08070", faint:"#c0a898",
  brown:"#8b5e3c", brownLight:"#8b5e3c22", green:"#3a8c6a",
};

const LEVEL_COLORS = ["#91c98a","#a8d072","#ccd460","#e8c840","#f0a830","#f08820","#e86030","#d84040","#c02828","#9a1010"];
const EYE_COLORS   = ["#b8dff5","#96ceee","#74bde7","#52abdf","#3a96cc","#2a7fb0","#1e6894","#135278","#0a3c5c","#052840"];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function levelColor(p, isEye=false) { return (isEye?EYE_COLORS:LEVEL_COLORS)[Math.max(0,Math.min(9,p-1))]; }
function dkey(y,m,d) { return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`; }
function daysInMonth(y,m) { return new Date(y,m+1,0).getDate(); }
function firstDay(y,m)    { return new Date(y,m,1).getDay(); }
function getTodayKey()    { const n=new Date(); return dkey(n.getFullYear(),n.getMonth(),n.getDate()); }
function parseDateKey(k)  { const [y,m,d]=k.split("-"); return {y:parseInt(y),m:parseInt(m),d:parseInt(d)}; }
function emptyH() { return {pain:0,stress:"",time:"",duration:"",cycle:[],symptoms:[],notes:""}; }
function emptyE() { return {level:0,time:"",symptoms:[],notes:""}; }

// ─── CSV export ───────────────────────────────────────────────────────────────
function exportCSV(hRecs, eRecs, mRecs, lang) {
  const t = T[lang];
  const q = v => `"${String(v??"").replace(/"/g,'""')}"`;
  const hRows = Object.entries(hRecs).sort().map(([date,v])=>[
    q(date), q(lang==="zh"?"頭痛":"Headache"), v.pain, q(v.stress||""), q(v.time||""),
    v.duration!==""?Number(v.duration):"",
    (v.cycle||[]).includes("period")?"✓":"",
    (v.cycle||[]).includes("ovulation")?"✓":"",
    (v.cycle||[]).includes("pms")?"✓":"",
    ...t.hSymps.map(s=>(v.symptoms||[]).includes(s.id)?"✓":""),
    q(v.notes||""), "",
    ...t.eSymps.map(()=>""),
  ]);
  const eRows = Object.entries(eRecs).sort().map(([date,v])=>[
    q(date), q(lang==="zh"?"乾眼":"Dry Eye"), "","", q(v.time||""),"","","","",
    ...t.hSymps.map(()=>""),
    q(v.notes||""), v.level,
    ...t.eSymps.map(s=>(v.symptoms||[]).includes(s.id)?"✓":""),
  ]);
  const mRows = Object.entries(mRecs).sort().map(([date,v])=>[
    q(date), q(lang==="zh"?"心情":"Mood"), "","", "","","","","",
    ...T[lang].hSymps.map(()=>""),
    q(v.notes||""), "",
    ...T[lang].eSymps.map(()=>""),
    q(v.mood||""),
  ]);
  const typeLabel  = lang==="zh"?"類型":"Type";
  const painLabel  = lang==="zh"?"疼痛指數":"Pain";
  const stressLbl  = lang==="zh"?"壓力":"Stress";
  const timeLabel  = lang==="zh"?"時間":"Time";
  const durLabel   = lang==="zh"?"持續(hr)":"Duration(hr)";
  const eyeLvlLbl  = lang==="zh"?"乾眼指數":"Eye Level";
  const hdr = [
    "Date", typeLabel, painLabel, stressLbl, timeLabel, durLabel,
    "Period","Ovulation","PMS",
    ...t.hSymps.map(s=>s.label),
    "Notes", eyeLvlLbl,
    ...t.eSymps.map(s=>s.label),
  ].map(q);
  const all = [...hRows,...eRows,...mRows].sort((a,b)=>a[0].localeCompare(b[0]));
  const csv = [hdr,...all].map(r=>r.join(",")).join("\n");
  const blob = new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement("a"),{
    href:url, download:`health_log_${new Date().toISOString().slice(0,10)}.csv`
  });
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

// ─── Shared UI ────────────────────────────────────────────────────────────────
function SecLabel({children}) {
  return <span style={{display:"block",fontSize:11,fontWeight:700,letterSpacing:1.1,
    color:C.muted,textTransform:"uppercase",fontFamily:"system-ui",marginBottom:10}}>{children}</span>;
}
function Card({children,style}) {
  return <div style={{background:C.card,borderRadius:16,padding:"14px 16px",
    border:`1.5px solid ${C.border}`,marginBottom:14,...style}}>{children}</div>;
}
function MiniBar({val,max,color}) {
  const pct = max>0?Math.round((val/max)*100):0;
  return <div style={{flex:1,height:10,borderRadius:5,background:"#f0e8e0",overflow:"hidden"}}>
    <div style={{height:"100%",width:`${pct}%`,borderRadius:5,background:color,transition:"width .4s"}}/>
  </div>;
}
function StatCard({val,label,accent}) {
  return <div style={{background:C.card,borderRadius:16,padding:"14px 16px",
    border:`1.5px solid ${accent}33`,boxShadow:`0 2px 8px ${accent}11`}}>
    <div style={{fontSize:30,fontWeight:800,color:accent,fontFamily:"system-ui",lineHeight:1}}>{val}</div>
    <div style={{fontSize:12,color:C.muted,fontFamily:"system-ui",marginTop:4}}>{label}</div>
  </div>;
}
function Chip({active,color,onClick,children}) {
  return <button onClick={onClick} style={{
    padding:"7px 14px",borderRadius:20,cursor:"pointer",fontFamily:"system-ui",
    border:`1.5px solid ${active?color:C.border}`,
    background:active?color+"22":"#fffbf7",
    color:active?color:"#9a8070",
    fontSize:13,fontWeight:active?600:400,transition:"all .15s",
  }}>{children}</button>;
}
function LevelPicker({value,onChange,isEye}) {
  return <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:6}}>
    {[1,2,3,4,5,6,7,8,9,10].map(n=>{
      const sel=value===n, col=levelColor(n,isEye);
      return <button key={n} onClick={()=>onChange(n)} style={{
        height:42,borderRadius:12,cursor:"pointer",fontFamily:"system-ui",
        border:sel?"2.5px solid #3a2a1e":"2px solid transparent",
        background:col+(sel?"ff":"66"),
        color:sel?"#fff":"#5a3a20",
        fontSize:14,fontWeight:700,
        transform:sel?"scale(1.08)":"scale(1)",transition:"all .15s",
        boxShadow:sel?`0 2px 8px ${col}88`:"none",
      }}>{n}</button>;
    })}
  </div>;
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [hRecs,      setHRecs]      = useState({});
  const [eRecs,      setERecs]      = useState({});
  const [mRecs,      setMRecs]      = useState({});
  const [sRecs,      setSRecs]      = useState({});
  const [cRecs,      setCRecs]      = useState({});
  const [loaded,     setLoaded]     = useState(false);
  const [lang,       setLang]       = useState("zh");   // "zh" | "en"
  const [tab,        setTab]        = useState("calendar");
  const [view,       setView]       = useState("calendar");
  const [calFilter,  setCalFilter]  = useState("all");
  const [showFilter, setShowFilter] = useState(false);
  const [year,       setYear]       = useState(()=>new Date().getFullYear());
  const [month,      setMonth]      = useState(()=>new Date().getMonth());
  const [selKey,     setSelKey]     = useState(null);
  const [hForm,      setHForm]      = useState(emptyH);
  const [eForm,      setEForm]      = useState(emptyE);
  const [mForm,      setMForm]      = useState({mood:"",notes:""});
  const [sForm,      setSForm]      = useState({level:"",notes:""});
  const [cForm,      setCForm]      = useState({phase:"",notes:""});
  const [exported,   setExported]   = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle"); // "idle"|"saving"|"saved"|"error"

  // Load all data
  useEffect(()=>{
    fbLoadAll().then(({headache,eye,mood,stress,cycle,lang:lg})=>{
      setHRecs(headache); setERecs(eye); setMRecs(mood);
      setSRecs(stress); setCRecs(cycle);
      if(lg) setLang(lg);
      setLoaded(true);
    });
  },[]);

  const persistH = useCallback(async nr=>{
    setHRecs(nr); setSaveStatus("saving");
    try { await fbSave(PATHS.headache,nr); setSaveStatus("saved"); }
    catch { setSaveStatus("error"); }
    setTimeout(()=>setSaveStatus("idle"),2000);
  },[]);
  const persistE = useCallback(async nr=>{
    setERecs(nr); setSaveStatus("saving");
    try { await fbSave(PATHS.eye,nr); setSaveStatus("saved"); }
    catch { setSaveStatus("error"); }
    setTimeout(()=>setSaveStatus("idle"),2000);
  },[]);
  const persistM = useCallback(async nr=>{
    setMRecs(nr); setSaveStatus("saving");
    try { await fbSave(PATHS.mood,nr); setSaveStatus("saved"); }
    catch { setSaveStatus("error"); }
    setTimeout(()=>setSaveStatus("idle"),2000);
  },[]);
  const persistS = useCallback(async nr=>{
    setSRecs(nr); setSaveStatus("saving");
    try { await fbSave(PATHS.stress,nr); setSaveStatus("saved"); }
    catch { setSaveStatus("error"); }
    setTimeout(()=>setSaveStatus("idle"),2000);
  },[]);
  const persistC = useCallback(async nr=>{
    setCRecs(nr); setSaveStatus("saving");
    try { await fbSave(PATHS.cycle,nr); setSaveStatus("saved"); }
    catch { setSaveStatus("error"); }
    setTimeout(()=>setSaveStatus("idle"),2000);
  },[]);

  async function toggleLang() {
    const next = lang==="zh"?"en":"zh";
    setLang(next);
    await fbSave(PATHS.lang, next);
  }

  const t = T[lang];

  // ── Navigation ──────────────────────────────────────────────────────────────
  function goTab(tb) { setTab(tb); setView(tb); setShowFilter(false); }
  function prevMonth() { setYear(y=>month===0?y-1:y); setMonth(m=>m===0?11:m-1); }
  function nextMonth() { setYear(y=>month===11?y+1:y); setMonth(m=>m===11?0:m+1); }

  // ── Open ────────────────────────────────────────────────────────────────────
  function openDay(d) {
    const k=dkey(year,month,d); setSelKey(k);
    const hasH=!!hRecs[k],hasE=!!eRecs[k],hasM=!!mRecs[k],hasS=!!sRecs[k],hasC=!!cRecs[k];
    if(hasH){setHForm({...hRecs[k]});if(hasE)setEForm({...eRecs[k]});if(hasM)setMForm({...mRecs[k]});if(hasS)setSForm({...sRecs[k]});if(hasC)setCForm({...cRecs[k]});setView("h_detail");}
    else if(hasE){setEForm({...eRecs[k]});if(hasM)setMForm({...mRecs[k]});if(hasS)setSForm({...sRecs[k]});if(hasC)setCForm({...cRecs[k]});setView("e_detail");}
    else if(hasM){setMForm({...mRecs[k]});if(hasS)setSForm({...sRecs[k]});if(hasC)setCForm({...cRecs[k]});setView("m_detail");}
    else if(hasS){setSForm({...sRecs[k]});if(hasC)setCForm({...cRecs[k]});setView("s_detail");}
    else if(hasC){setCForm({...cRecs[k]});setView("c_detail");}
    else setView("picker");
  }
  function openNew(){setSelKey(getTodayKey());setView("picker");}
  function pickType(type){
    const k=selKey||getTodayKey();
    if(type==="headache"){setHForm(hRecs[k]?{...hRecs[k]}:emptyH());setView("h_form");}
    else if(type==="eye"){setEForm(eRecs[k]?{...eRecs[k]}:emptyE());setView("e_form");}
    else if(type==="mood"){setMForm(mRecs[k]?{...mRecs[k]}:{mood:"",notes:""});setView("m_form");}
    else if(type==="stress"){setSForm(sRecs[k]?{...sRecs[k]}:{level:"",notes:""});setView("s_form");}
    else{setCForm(cRecs[k]?{...cRecs[k]}:{phase:"",notes:""});setView("c_form");}
  }

  // ── Form actions ────────────────────────────────────────────────────────────
  async function submitH(){if(hForm.pain===0)return;await persistH({...hRecs,[selKey]:{...hForm}});setView(tab);}
  async function submitE(){if(!eForm.level)return;await persistE({...eRecs,[selKey]:{...eForm}});setView(tab);}
  async function submitM(){if(!mForm.mood)return;await persistM({...mRecs,[selKey]:{...mForm}});setView(tab);}
  async function submitS(){if(!sForm.level)return;await persistS({...sRecs,[selKey]:{...sForm}});setView(tab);}
  async function submitC(){if(!cForm.phase)return;await persistC({...cRecs,[selKey]:{...cForm}});setView(tab);}
  async function deleteH(){const u={...hRecs};delete u[selKey];await persistH(u);setView(tab);}
  async function deleteE(){const u={...eRecs};delete u[selKey];await persistE(u);setView(tab);}
  async function deleteM(){const u={...mRecs};delete u[selKey];await persistM(u);setView(tab);}
  async function deleteS(){const u={...sRecs};delete u[selKey];await persistS(u);setView(tab);}
  async function deleteC(){const u={...cRecs};delete u[selKey];await persistC(u);setView(tab);}
  const toggleHSym=id=>setHForm(f=>({...f,symptoms:f.symptoms.includes(id)?f.symptoms.filter(s=>s!==id):[...f.symptoms,id]}));
  const toggleCyc =id=>setHForm(f=>({...f,cycle:f.cycle.includes(id)?f.cycle.filter(c=>c!==id):[...f.cycle,id]}));
  const toggleESym=id=>setEForm(f=>({...f,symptoms:f.symptoms.includes(id)?f.symptoms.filter(s=>s!==id):[...f.symptoms,id]}));

  // ── Export ──────────────────────────────────────────────────────────────────
  function handleExport(){exportCSV(hRecs,eRecs,mRecs,lang);setExported(true);setTimeout(()=>setExported(false),2500);}

  // ── Format date key ─────────────────────────────────────────────────────────
  function fmtKey(k){
    if(!k)return "";
    const {y,m,d}=parseDateKey(k);
    return t.formatDate(y,m,d);
  }

  // ── Stats ───────────────────────────────────────────────────────────────────
  const stats = useMemo(()=>{
    const allH=Object.entries(hRecs).sort(([a],[b])=>a.localeCompare(b));
    const allE=Object.entries(eRecs).sort(([a],[b])=>a.localeCompare(b));
    const allM=Object.entries(mRecs).sort(([a],[b])=>a.localeCompare(b));
    const allS=Object.entries(sRecs).sort(([a],[b])=>a.localeCompare(b));
    const allC=Object.entries(cRecs).sort(([a],[b])=>a.localeCompare(b));
    if(!allH.length&&!allE.length&&!allM.length&&!allS.length&&!allC.length)return null;
    const todayKey=getTodayKey();
    const cutoff=new Date();cutoff.setDate(cutoff.getDate()-89);
    const cKey=dkey(cutoff.getFullYear(),cutoff.getMonth(),cutoff.getDate());
    const recentH=allH.filter(([k])=>k>=cKey);
    const recentE=allE.filter(([k])=>k>=cKey);
    const recentM=allM.filter(([k])=>k>=cKey);
    const recentS=allS.filter(([k])=>k>=cKey);
    const recentC=allC.filter(([k])=>k>=cKey);
    // Only real headache records (pain > 0) for symptom/pain stats
    const recentHReal=recentH.filter(([,v])=>v.pain>0);
    const moodCounts=Object.fromEntries(t.moods.map(m=>[m.id,0]));
    recentM.forEach(([,v])=>{if(v.mood&&v.mood in moodCounts)moodCounts[v.mood]++;});
    const phaseCounts=Object.fromEntries(t.cyclePhases.map(p=>[p.id,0]));
    recentC.forEach(([,v])=>{if(v.phase&&v.phase in phaseCounts)phaseCounts[v.phase]++;});
    const strCounts2=Object.fromEntries([{id:"low"},{id:"medium"},{id:"high"},{id:"very_high"}].map(s=>[s.id,0]));
    recentS.forEach(([,v])=>{if(v.level&&v.level in strCounts2)strCounts2[v.level]++;});
    const now=new Date();
    const monthly=Array.from({length:6},(_,i)=>{
      const d=new Date(now.getFullYear(),now.getMonth()-(5-i),1);
      const px=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
      return{
        label:lang==="zh"?`${d.getMonth()+1}月`:T.en.months[d.getMonth()],
        hCount:allH.filter(([k])=>k.startsWith(px)).length,
        eCount:allE.filter(([k])=>k.startsWith(px)).length,
        mCount:allM.filter(([k])=>k.startsWith(px)).length,
        sCount:allS.filter(([k])=>k.startsWith(px)).length,
        cCount:allC.filter(([k])=>k.startsWith(px)).length,
      };
    });
    const symCounts=Object.fromEntries(t.hSymps.map(s=>[s.id,0]));
    recentHReal.forEach(([,v])=>(v.symptoms||[]).forEach(s=>{if(s in symCounts)symCounts[s]++;}));
    // cyeCounts removed from headache (cycle is now its own record type)
    const cyeCounts={};
    const STRESS_IDS=["low","medium","high","very_high"];
    const strCounts=Object.fromEntries(STRESS_IDS.map(id=>[id,0]));
    // Note: stress in headache form was removed; strCounts2 tracks standalone stress records
    const eyeSymCounts=Object.fromEntries(t.eSymps.map(s=>[s.id,0]));
    recentE.forEach(([,v])=>(v.symptoms||[]).forEach(s=>{if(s in eyeSymCounts)eyeSymCounts[s]++;}));
    const allHReal=allH.filter(([,v])=>v.pain>0);
    const hPains=allHReal.map(([,v])=>v.pain);
    const eLevels=allE.map(([,v])=>v.level);
    const avgHP=hPains.length?+(hPains.reduce((a,b)=>a+b,0)/hPains.length).toFixed(1):0;
    const avgEL=eLevels.length?+(eLevels.reduce((a,b)=>a+b,0)/eLevels.length).toFixed(1):0;
    const dowH=Array(7).fill(0);
    allHReal.forEach(([k])=>{dowH[new Date(k+"T12:00:00").getDay()]++;});
    let streak=0,check=new Date();
    while(streak<=365){
      const k=dkey(check.getFullYear(),check.getMonth(),check.getDate());
      if(k>todayKey){check.setDate(check.getDate()-1);continue;}
      // pain=-1 means "no headache logged" — counts as headache-free for streak
      if(hRecs[k]&&hRecs[k].pain>0)break;
      streak++;check.setDate(check.getDate()-1);
    }
    return{
      totalH:allHReal.length, totalE:allE.length, totalM:allM.length,
      totalS:allS.length, totalC:allC.length,
      totalNoH:allH.filter(([,v])=>v.pain===-1).length,
      avgHP, avgEL, monthly, symCounts, eyeSymCounts,
      moodCounts, phaseCounts, strCounts2,
      dowH, streak,
      recent5H:allHReal.slice(-5).reverse(),
      recent5E:allE.slice(-5).reverse(),
      recent5M:allM.slice(-5).reverse(),
      recent5S:allS.slice(-5).reverse(),
      recent5C:allC.slice(-5).reverse(),
      peakDow:dowH.indexOf(Math.max(...dowH)),
    };
  },[hRecs,eRecs,mRecs,sRecs,cRecs,lang]);

  // ── Calendar derived ────────────────────────────────────────────────────────
  const calDays=daysInMonth(year,month);
  const calOffset=firstDay(year,month);
  const mpfx=`${year}-${String(month+1).padStart(2,"0")}`;
  const mHCount=Object.entries(hRecs).filter(([k,v])=>k.startsWith(mpfx)&&v.pain>0).length;
  const mECount=Object.keys(eRecs).filter(k=>k.startsWith(mpfx)).length;
  const mMCount=Object.keys(mRecs).filter(k=>k.startsWith(mpfx)).length;
  const mSCount=Object.keys(sRecs).filter(k=>k.startsWith(mpfx)).length;
  const mCCount=Object.keys(cRecs).filter(k=>k.startsWith(mpfx)).length;

  if(!loaded) return(
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",
      justifyContent:"center", background:C.bg,fontFamily:"Georgia,serif",color:C.faint,gap:12}}>
      <div style={{fontSize:32}}>🌿</div>
      <div style={{fontSize:16}}>{lang==="zh"?"連接資料庫中…":"Connecting…"}</div>
      <div style={{fontSize:12,color:C.faint,fontFamily:"system-ui"}}>
        {lang==="zh"?"首次載入需要幾秒鐘":"First load may take a few seconds"}
      </div>
    </div>
  );

  const inp={width:"100%",padding:"10px 12px",borderRadius:10,
    border:`1.5px solid ${C.border}`,background:"#fffbf7",
    fontSize:14,color:C.text,fontFamily:"inherit",boxSizing:"border-box",outline:"none"};

  // ── Lang toggle button (reused everywhere) ──────────────────────────────────
  const LangBtn = ()=>(
    <button onClick={toggleLang} style={{
      padding:"5px 12px",borderRadius:20,cursor:"pointer",
      border:`1.5px solid ${C.border}`,background:C.card,
      fontSize:12,fontFamily:"system-ui",fontWeight:700,color:C.brown,
      letterSpacing:.5,
    }}>{lang==="zh"?"EN":"中文"}</button>
  );

  // ── Tab bar ─────────────────────────────────────────────────────────────────
  const TabBar=()=>(
    <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
      width:"100%",maxWidth:430,background:"#fffaf6",
      borderTop:`1.5px solid ${C.border}`,display:"flex",zIndex:150,
      paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
      <button onClick={()=>goTab("calendar")} style={{
        flex:1,padding:"10px 4px 14px",display:"flex",flexDirection:"column",
        alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",
        color:tab==="calendar"?C.accent:C.faint,fontSize:10,fontFamily:"system-ui",
        fontWeight:tab==="calendar"?700:400}}>
        <span style={{fontSize:20,lineHeight:1}}>📅</span>{t.calTab}
      </button>
      <button onClick={openNew} style={{
        flex:"0 0 64px",margin:"6px 10px",borderRadius:16,
        background:"linear-gradient(135deg,#e8647a,#c04060)",
        color:"#fff",border:"none",fontSize:26,cursor:"pointer",
        boxShadow:"0 2px 12px #d64d6a44",
        display:"flex",alignItems:"center",justifyContent:"center"}}>＋</button>
      <button onClick={()=>goTab("dashboard")} style={{
        flex:1,padding:"10px 4px 14px",display:"flex",flexDirection:"column",
        alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",
        color:tab==="dashboard"?C.accent:C.faint,fontSize:10,fontFamily:"system-ui",
        fontWeight:tab==="dashboard"?700:400}}>
        <span style={{fontSize:20,lineHeight:1}}>📊</span>{t.dashTab}
      </button>
    </div>
  );

  // ── Form header ─────────────────────────────────────────────────────────────
  const FormHeader=({title,accent})=>(
    <div style={{padding:"18px 20px 14px",display:"flex",alignItems:"center",gap:10,
      borderBottom:`1.5px solid ${C.border}`,background:C.bg,position:"sticky",top:0,zIndex:10}}>
      <button onClick={()=>setView(tab)} style={{background:"none",border:"none",fontSize:24,
        cursor:"pointer",color:C.brown,padding:0,lineHeight:1}}>←</button>
      <span style={{fontSize:17,fontWeight:700,color:accent||"#5a2d1a"}}>{title}</span>
      <span style={{marginLeft:"auto",fontSize:12,color:C.muted,
        background:"#f0e4d8",padding:"3px 10px",borderRadius:10,fontFamily:"system-ui"}}>
        {fmtKey(selKey)}
      </span>
    </div>
  );

  // ════════════════════════════════════════════════════════════════════════════
  // TYPE PICKER
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="picker") return(
    <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(58,42,30,0.5)",
      display:"flex",alignItems:"flex-end",justifyContent:"center"}}
      onClick={()=>setView(tab)}>
      <div onClick={e=>e.stopPropagation()} style={{background:C.bg,
        borderRadius:"20px 20px 0 0",padding:"24px 20px 40px",width:"100%",maxWidth:430}}>
        <div style={{textAlign:"center",marginBottom:20}}>
          <div style={{fontSize:16,fontWeight:700,color:C.text}}>{t.pickerTitle}</div>
          <div style={{fontSize:12,color:C.muted,fontFamily:"system-ui",marginTop:4}}>{fmtKey(selKey)}</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
          <button onClick={()=>pickType("headache")} style={{padding:"20px 12px",borderRadius:16,cursor:"pointer",
            background:"linear-gradient(135deg,#fde8ec,#fbd0d8)",border:"1.5px solid #f0b0bc",color:"#c03050",
            display:"flex",flexDirection:"column",alignItems:"center",gap:8,aspectRatio:"1",justifyContent:"center"}}>
            <span style={{fontSize:32}}>🤕</span>
            <span style={{fontSize:14,fontWeight:700}}>{t.pickerH}</span>
            <span style={{fontSize:10,color:"#c03050aa",fontFamily:"system-ui",textAlign:"center"}}>{t.pickerHSub}</span>
          </button>
          <button onClick={()=>pickType("eye")} style={{padding:"20px 12px",borderRadius:16,cursor:"pointer",
            background:"linear-gradient(135deg,#e0f0fb,#c8e4f8)",border:"1.5px solid #a0c8e8",color:"#1a6090",
            display:"flex",flexDirection:"column",alignItems:"center",gap:8,aspectRatio:"1",justifyContent:"center"}}>
            <span style={{fontSize:32}}>👁️</span>
            <span style={{fontSize:14,fontWeight:700}}>{t.pickerE}</span>
            <span style={{fontSize:10,color:"#1a6090aa",fontFamily:"system-ui",textAlign:"center"}}>{t.pickerESub}</span>
          </button>
          <button onClick={()=>pickType("mood")} style={{padding:"20px 12px",borderRadius:16,cursor:"pointer",
            background:"linear-gradient(135deg,#fef3d0,#fde8a0)",border:"1.5px solid #f0d060",color:"#8a6800",
            display:"flex",flexDirection:"column",alignItems:"center",gap:8,aspectRatio:"1",justifyContent:"center"}}>
            <span style={{fontSize:32}}>😊</span>
            <span style={{fontSize:14,fontWeight:700}}>{t.pickerM}</span>
            <span style={{fontSize:10,color:"#8a680099",fontFamily:"system-ui",textAlign:"center"}}>{t.pickerMSub}</span>
          </button>
          <button onClick={()=>pickType("stress")} style={{padding:"20px 12px",borderRadius:16,cursor:"pointer",
            background:"linear-gradient(135deg,#fde8dc,#fcd0b8)",border:"1.5px solid #f0a880",color:"#a04020",
            display:"flex",flexDirection:"column",alignItems:"center",gap:8,aspectRatio:"1",justifyContent:"center"}}>
            <span style={{fontSize:32}}>😤</span>
            <span style={{fontSize:14,fontWeight:700}}>{t.pickerS}</span>
            <span style={{fontSize:10,color:"#a0402099",fontFamily:"system-ui",textAlign:"center"}}>{t.pickerSSub}</span>
          </button>
        </div>
        {/* Cycle — full width below */}
        <button onClick={()=>pickType("cycle")} style={{display:"flex",width:"100%",padding:"16px 18px",
          borderRadius:16,cursor:"pointer",marginBottom:12,
          background:"linear-gradient(135deg,#fde8f0,#f8c8dc)",border:"1.5px solid #f0a0c0",color:"#a02060",
          alignItems:"center",gap:14}}>
          <span style={{fontSize:28}}>🌸</span>
          <div style={{textAlign:"left"}}>
            <div style={{fontSize:15,fontWeight:700}}>{t.pickerC}</div>
            <div style={{fontSize:11,color:"#a0206099",fontFamily:"system-ui",marginTop:2}}>{t.pickerCSub}</div>
          </div>
        </button>
        <button onClick={()=>setView(tab)} style={{display:"block",width:"100%",marginTop:16,padding:"12px",
          borderRadius:12,border:`1.5px solid ${C.border}`,background:"transparent",color:C.muted,
          fontSize:14,cursor:"pointer",fontFamily:"system-ui"}}>{t.cancel}</button>
      </div>
    </div>
  );

  // ════════════════════════════════════════════════════════════════════════════
  // HEADACHE FORM / DETAIL
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="h_form"||view==="h_detail"){
    const isDetail=view==="h_detail";
    return(
      <div style={{position:"fixed",inset:0,zIndex:200,background:C.bg,
        overflowY:"auto",maxWidth:430,margin:"0 auto",fontFamily:"Georgia,serif",color:C.text}}>
        <FormHeader title={isDetail?t.hFormDetail:t.hFormNew} accent="#c03050"/>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.painLabel(hForm.pain)}</SecLabel>
          {/* No headache toggle */}
          <button onClick={()=>setHForm(f=>({...f,pain:f.pain===-1?0:-1}))} style={{
            display:"block",width:"100%",marginBottom:12,padding:"12px",
            borderRadius:12,cursor:"pointer",fontFamily:"system-ui",fontSize:14,fontWeight:700,
            border:`2px solid ${hForm.pain===-1?"#3a8c6a":"#d8c8b8"}`,
            background:hForm.pain===-1?"#3a8c6a22":"#fffbf7",
            color:hForm.pain===-1?C.green:"#9a8070",
            transition:"all .15s",
          }}>{hForm.pain===-1?t.noHeadacheOn:t.noHeadache}</button>
          {/* Pain level picker — disabled when no-headache selected */}
          <div style={{opacity:hForm.pain===-1?0.3:1,pointerEvents:hForm.pain===-1?"none":"auto",transition:"opacity .2s"}}>
            <LevelPicker value={hForm.pain===-1?0:hForm.pain} onChange={v=>setHForm(f=>({...f,pain:v}))} isEye={false}/>
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <div style={{display:"flex",gap:10}}>
            <div style={{flex:1}}>
              <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",fontWeight:600,display:"block",marginBottom:4}}>
                {t.startTime}
              </span>
              <input type="time" value={hForm.time} onChange={e=>setHForm(f=>({...f,time:e.target.value}))} style={inp}/>
            </div>
            <div style={{flex:1}}>
              <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",fontWeight:600,display:"block",marginBottom:4}}>
                {t.duration}
              </span>
              <input type="number" placeholder={t.durationPH} min="0" step="0.5"
                value={hForm.duration} onChange={e=>setHForm(f=>({...f,duration:e.target.value}))} style={inp}/>
            </div>
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.sympLabel}</SecLabel>
          <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
            {t.hSymps.map(s=>(
              <Chip key={s.id} active={hForm.symptoms.includes(s.id)} color={C.brown}
                onClick={()=>toggleHSym(s.id)}>{s.emoji} {s.label}</Chip>
            ))}
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.notesLabel}</SecLabel>
          <textarea placeholder={t.notesPH} value={hForm.notes}
            onChange={e=>setHForm(f=>({...f,notes:e.target.value}))}
            style={{...inp,minHeight:80,resize:"vertical"}}/>
        </div>

        <button onClick={submitH} style={{
          display:"block",width:"calc(100% - 40px)",margin:"22px 20px 10px",
          padding:"15px",borderRadius:14,border:"none",
          background:hForm.pain!==0
            ? hForm.pain===-1
              ? "linear-gradient(135deg,#5aac7a,#3a8c6a)"
              : "linear-gradient(135deg,#e8647a,#c04060)"
            : "#e0cfc0",
          color:hForm.pain!==0?"#fff":"#b0a090",
          fontSize:16,fontWeight:700,cursor:hForm.pain!==0?"pointer":"not-allowed",
          fontFamily:"inherit",letterSpacing:".5px",
          boxShadow:hForm.pain!==0?(hForm.pain===-1?"0 4px 14px #3a8c6a44":"0 4px 14px #d64d6a44"):"none",
          transition:"all .2s"}}>
          {isDetail?t.update:t.save}
        </button>
        {isDetail&&<button onClick={deleteH} style={{display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",
          padding:"12px",borderRadius:14,border:`1.5px solid ${C.accent}`,
          background:"transparent",color:C.accent,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
          {t.deleteBtn}
        </button>}
        {isDetail&&eRecs[selKey]&&<button onClick={()=>{setEForm({...eRecs[selKey]});setView("e_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:`1.5px solid ${C.eye}`,background:C.eye+"11",color:C.eye,fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToEye}</button>}
        {isDetail&&mRecs[selKey]&&<button onClick={()=>{setMForm({...mRecs[selKey]});setView("m_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 30px",padding:"12px",borderRadius:14,
          border:"1.5px solid #c8a820",background:"#c8a82011",color:"#8a6800",fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToM}</button>}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DRY EYE FORM / DETAIL
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="e_form"||view==="e_detail"){
    const isDetail=view==="e_detail";
    return(
      <div style={{position:"fixed",inset:0,zIndex:200,background:C.bg,
        overflowY:"auto",maxWidth:430,margin:"0 auto",fontFamily:"Georgia,serif",color:C.text}}>
        <FormHeader title={isDetail?t.eFormDetail:t.eFormNew} accent="#1a6090"/>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.eyeLabel(eForm.level)}</SecLabel>
          <LevelPicker value={eForm.level} onChange={v=>setEForm(f=>({...f,level:v}))} isEye={true}/>
          <div style={{display:"flex",justifyContent:"space-between",marginTop:6,
            fontSize:10,color:C.muted,fontFamily:"system-ui"}}>
            <span>{t.eyeMin}</span><span>{t.eyeMax}</span>
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",fontWeight:600,display:"block",marginBottom:4}}>
            {t.recTime}
          </span>
          <input type="time" value={eForm.time} onChange={e=>setEForm(f=>({...f,time:e.target.value}))} style={inp}/>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.eyeSympLabel}</SecLabel>
          <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
            {t.eSymps.map(s=>(
              <Chip key={s.id} active={eForm.symptoms.includes(s.id)} color={C.eye}
                onClick={()=>toggleESym(s.id)}>{s.emoji} {s.label}</Chip>
            ))}
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.notesLabel}</SecLabel>
          <textarea placeholder={t.eyeNotesPH} value={eForm.notes}
            onChange={e=>setEForm(f=>({...f,notes:e.target.value}))}
            style={{...inp,minHeight:80,resize:"vertical"}}/>
        </div>

        <button onClick={submitE} style={{
          display:"block",width:"calc(100% - 40px)",margin:"22px 20px 10px",
          padding:"15px",borderRadius:14,border:"none",
          background:eForm.level?"linear-gradient(135deg,#52abdf,#1a6090)":"#e0cfc0",
          color:eForm.level?"#fff":"#b0a090",
          fontSize:16,fontWeight:700,cursor:eForm.level?"pointer":"not-allowed",
          fontFamily:"inherit",letterSpacing:".5px",
          boxShadow:eForm.level?"0 4px 14px #3a96cc44":"none",transition:"all .2s"}}>
          {isDetail?t.update:t.save}
        </button>
        {isDetail&&<button onClick={deleteE} style={{display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",
          padding:"12px",borderRadius:14,border:`1.5px solid ${C.eye}`,
          background:"transparent",color:C.eye,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
          {t.deleteBtn}
        </button>}
        {isDetail&&hRecs[selKey]&&<button onClick={()=>{setHForm({...hRecs[selKey]});setView("h_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:`1.5px solid ${C.accent}`,background:C.accent+"11",color:C.accent,fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToH}</button>}
        {isDetail&&mRecs[selKey]&&<button onClick={()=>{setMForm({...mRecs[selKey]});setView("m_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 30px",padding:"12px",borderRadius:14,
          border:"1.5px solid #c8a820",background:"#c8a82011",color:"#8a6800",fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToM}</button>}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // MOOD FORM / DETAIL
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="m_form"||view==="m_detail"){
    const isDetail=view==="m_detail";
    return(
      <div style={{position:"fixed",inset:0,zIndex:200,background:C.bg,
        overflowY:"auto",maxWidth:430,margin:"0 auto",fontFamily:"Georgia,serif",color:C.text}}>
        <FormHeader title={isDetail?t.mFormDetail:t.mFormNew} accent="#8a6800"/>

        {/* Mood picker */}
        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.moodLabel}</SecLabel>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {t.moods.map(m=>{
              const sel=mForm.mood===m.id;
              return(
                <button key={m.id} onClick={()=>setMForm(f=>({...f,mood:f.mood===m.id?"":m.id}))}
                  style={{
                    display:"flex",alignItems:"center",gap:14,padding:"14px 16px",
                    borderRadius:14,cursor:"pointer",border:`2px solid ${sel?m.color:C.border}`,
                    background:sel?m.color:"#fffbf7",
                    color:sel?"#fff":C.text,
                    transition:"all .15s",
                    boxShadow:sel?`0 3px 12px ${m.color}55`:"none",
                  }}>
                  <span style={{fontSize:28,lineHeight:1}}>{m.emoji}</span>
                  <span style={{fontSize:16,fontWeight:sel?700:500,fontFamily:"system-ui"}}>{m.label}</span>
                  {sel&&<span style={{marginLeft:"auto",fontSize:18}}>✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.moodNotesLabel}</SecLabel>
          <textarea placeholder={t.moodNotesPH} value={mForm.notes}
            onChange={e=>setMForm(f=>({...f,notes:e.target.value}))}
            style={{...inp,minHeight:100,resize:"vertical"}}/>
        </div>

        <button onClick={submitM} style={{
          display:"block",width:"calc(100% - 40px)",margin:"22px 20px 10px",
          padding:"15px",borderRadius:14,border:"none",
          background:mForm.mood
            ? `linear-gradient(135deg,${t.moods.find(m=>m.id===mForm.mood)?.color||"#c8a820"},${t.moods.find(m=>m.id===mForm.mood)?.color||"#a08000"}cc)`
            : "#e0cfc0",
          color:mForm.mood?"#fff":"#b0a090",
          fontSize:16,fontWeight:700,cursor:mForm.mood?"pointer":"not-allowed",
          fontFamily:"inherit",letterSpacing:".5px",
          boxShadow:mForm.mood?"0 4px 14px rgba(0,0,0,0.2)":"none",transition:"all .2s"}}>
          {isDetail?t.update:t.save}
        </button>
        {isDetail&&<button onClick={deleteM} style={{display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",
          padding:"12px",borderRadius:14,border:"1.5px solid #c8a820",
          background:"transparent",color:"#8a6800",fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
          {t.deleteBtn}
        </button>}
        {isDetail&&hRecs[selKey]&&<button onClick={()=>{setHForm({...hRecs[selKey]});setView("h_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:`1.5px solid ${C.accent}`,background:C.accent+"11",color:C.accent,fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToH}</button>}
        {isDetail&&eRecs[selKey]&&<button onClick={()=>{setEForm({...eRecs[selKey]});setView("e_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:`1.5px solid ${C.eye}`,background:C.eye+"11",color:C.eye,fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToEye}</button>}
        {isDetail&&sRecs[selKey]&&<button onClick={()=>{setSForm({...sRecs[selKey]});setView("s_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 30px",padding:"12px",borderRadius:14,
          border:"1.5px solid #e0874a",background:"#e0874a11",color:"#a04020",fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToS}</button>}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // STRESS FORM / DETAIL
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="s_form"||view==="s_detail"){
    const isDetail=view==="s_detail";
    const STRESS_OPTS=[
      {id:"low",      label:lang==="zh"?"低":"Low",      emoji:"😌", color:"#91c98a"},
      {id:"medium",   label:lang==="zh"?"中":"Medium",   emoji:"😐", color:"#f0a830"},
      {id:"high",     label:lang==="zh"?"高":"High",     emoji:"😤", color:"#e86030"},
      {id:"very_high",label:lang==="zh"?"很高":"Very high",emoji:"🤯",color:"#c02828"},
    ];
    return(
      <div style={{position:"fixed",inset:0,zIndex:200,background:C.bg,
        overflowY:"auto",maxWidth:430,margin:"0 auto",fontFamily:"Georgia,serif",color:C.text}}>
        <FormHeader title={isDetail?t.sFormDetail:t.sFormNew} accent="#a04020"/>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.stressPickLabel}</SecLabel>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {STRESS_OPTS.map(s=>{
              const sel=sForm.level===s.id;
              return(
                <button key={s.id} onClick={()=>setSForm(f=>({...f,level:f.level===s.id?"":s.id}))}
                  style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",
                    borderRadius:14,cursor:"pointer",
                    border:`2px solid ${sel?s.color:C.border}`,
                    background:sel?s.color:"#fffbf7",
                    color:sel?"#fff":C.text,
                    transition:"all .15s",
                    boxShadow:sel?`0 3px 12px ${s.color}55`:"none"}}>
                  <span style={{fontSize:28,lineHeight:1}}>{s.emoji}</span>
                  <span style={{fontSize:16,fontWeight:sel?700:500,fontFamily:"system-ui"}}>{s.label}</span>
                  {sel&&<span style={{marginLeft:"auto",fontSize:18}}>✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.notesLabel}</SecLabel>
          <textarea placeholder={t.notesPH} value={sForm.notes}
            onChange={e=>setSForm(f=>({...f,notes:e.target.value}))}
            style={{...inp,minHeight:80,resize:"vertical"}}/>
        </div>

        <button onClick={submitS} style={{
          display:"block",width:"calc(100% - 40px)",margin:"22px 20px 10px",
          padding:"15px",borderRadius:14,border:"none",
          background:sForm.level
            ? `linear-gradient(135deg,${STRESS_OPTS.find(s=>s.id===sForm.level)?.color||"#e86030"},${STRESS_OPTS.find(s=>s.id===sForm.level)?.color||"#c04010"}cc)`
            : "#e0cfc0",
          color:sForm.level?"#fff":"#b0a090",
          fontSize:16,fontWeight:700,cursor:sForm.level?"pointer":"not-allowed",
          fontFamily:"inherit",letterSpacing:".5px",
          boxShadow:sForm.level?"0 4px 14px rgba(0,0,0,0.2)":"none",transition:"all .2s"}}>
          {isDetail?t.update:t.save}
        </button>
        {isDetail&&<button onClick={deleteS} style={{display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",
          padding:"12px",borderRadius:14,border:"1.5px solid #e86030",
          background:"transparent",color:"#a04020",fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
          {t.deleteBtn}
        </button>}
        {isDetail&&hRecs[selKey]&&<button onClick={()=>{setHForm({...hRecs[selKey]});setView("h_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:`1.5px solid ${C.accent}`,background:C.accent+"11",color:C.accent,fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToH}</button>}
        {isDetail&&mRecs[selKey]&&<button onClick={()=>{setMForm({...mRecs[selKey]});setView("m_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:"1.5px solid #c8a820",background:"#c8a82011",color:"#8a6800",fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToM}</button>}
        {isDetail&&cRecs[selKey]&&<button onClick={()=>{setCForm({...cRecs[selKey]});setView("c_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 30px",padding:"12px",borderRadius:14,
          border:"1.5px solid #d64d6a",background:"#d64d6a11",color:"#a02060",fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToC}</button>}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // CYCLE FORM / DETAIL
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="c_form"||view==="c_detail"){
    const isDetail=view==="c_detail";
    return(
      <div style={{position:"fixed",inset:0,zIndex:200,background:C.bg,
        overflowY:"auto",maxWidth:430,margin:"0 auto",fontFamily:"Georgia,serif",color:C.text}}>
        <FormHeader title={isDetail?t.cFormDetail:t.cFormNew} accent="#a02060"/>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.cyclePickLabel}</SecLabel>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {t.cyclePhases.map(p=>{
              const sel=cForm.phase===p.id;
              return(
                <button key={p.id} onClick={()=>setCForm(f=>({...f,phase:f.phase===p.id?"":p.id}))}
                  style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",
                    borderRadius:14,cursor:"pointer",
                    border:`2px solid ${sel?p.color:C.border}`,
                    background:sel?p.color+"22":"#fffbf7",
                    color:sel?p.color:C.text,
                    transition:"all .15s",
                    boxShadow:sel?`0 3px 12px ${p.color}33`:"none"}}>
                  <span style={{fontSize:28,lineHeight:1}}>{p.emoji}</span>
                  <div style={{textAlign:"left"}}>
                    <div style={{fontSize:16,fontWeight:sel?700:500,fontFamily:"system-ui"}}>{p.label}</div>
                    <div style={{fontSize:11,color:sel?p.color:C.muted,fontFamily:"system-ui",marginTop:2}}>{p.desc}</div>
                  </div>
                  {sel&&<span style={{marginLeft:"auto",fontSize:18,color:p.color}}>✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{padding:"18px 20px 0"}}>
          <SecLabel>{t.notesLabel}</SecLabel>
          <textarea placeholder={lang==="zh"?"今天的感受、症狀…":"Symptoms, notes…"} value={cForm.notes}
            onChange={e=>setCForm(f=>({...f,notes:e.target.value}))}
            style={{...inp,minHeight:80,resize:"vertical"}}/>
        </div>

        <button onClick={submitC} style={{
          display:"block",width:"calc(100% - 40px)",margin:"22px 20px 10px",
          padding:"15px",borderRadius:14,border:"none",
          background:cForm.phase
            ? `linear-gradient(135deg,${t.cyclePhases.find(p=>p.id===cForm.phase)?.color||"#d64d6a"},${t.cyclePhases.find(p=>p.id===cForm.phase)?.color||"#a02060"}cc)`
            : "#e0cfc0",
          color:cForm.phase?"#fff":"#b0a090",
          fontSize:16,fontWeight:700,cursor:cForm.phase?"pointer":"not-allowed",
          fontFamily:"inherit",letterSpacing:".5px",
          boxShadow:cForm.phase?"0 4px 14px rgba(180,60,100,0.3)":"none",transition:"all .2s"}}>
          {isDetail?t.update:t.save}
        </button>
        {isDetail&&<button onClick={deleteC} style={{display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",
          padding:"12px",borderRadius:14,border:"1.5px solid #d64d6a",
          background:"transparent",color:"#a02060",fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>
          {t.deleteBtn}
        </button>}
        {isDetail&&hRecs[selKey]&&<button onClick={()=>{setHForm({...hRecs[selKey]});setView("h_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 12px",padding:"12px",borderRadius:14,
          border:`1.5px solid ${C.accent}`,background:C.accent+"11",color:C.accent,fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToH}</button>}
        {isDetail&&mRecs[selKey]&&<button onClick={()=>{setMForm({...mRecs[selKey]});setView("m_detail");}} style={{
          display:"block",width:"calc(100% - 40px)",margin:"0 20px 30px",padding:"12px",borderRadius:14,
          border:"1.5px solid #c8a820",background:"#c8a82011",color:"#8a6800",fontSize:14,
          cursor:"pointer",fontFamily:"system-ui"}}>{t.switchToM}</button>}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // DASHBOARD
  // ════════════════════════════════════════════════════════════════════════════
  if(view==="dashboard"){
    if(!stats) return(
      <div style={{minHeight:"100vh",background:C.bg,fontFamily:"Georgia,serif",color:C.text,paddingBottom:90}}>
        <div style={{padding:"20px 20px 12px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={{fontSize:22,fontWeight:700,color:"#5a2d1a"}}>{t.dashTitle}</span>
          <LangBtn/>
        </div>
        <div style={{textAlign:"center",padding:"60px 20px",color:C.faint,fontSize:15,lineHeight:1.8}}>
          {t.noStats}<br/><span style={{fontSize:13}}>{t.noStatsHint}</span>
        </div>
        <TabBar/>
      </div>
    );
    const maxM=Math.max(...stats.monthly.map(m=>Math.max(m.hCount,m.eCount,m.mCount,m.sCount||0,m.cCount||0)),1);
    const maxDow=Math.max(...stats.dowH,1);
    const maxSym=Math.max(...Object.values(stats.symCounts),1);
    const maxESym=Math.max(...Object.values(stats.eyeSymCounts),1);
    const maxStr=Math.max(...Object.values(stats.strCounts2||{}),1);
    return(
      <div style={{minHeight:"100vh",background:C.bg,fontFamily:"Georgia,serif",color:C.text,paddingBottom:90}}>
        <div style={{padding:"20px 20px 12px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={{fontSize:22,fontWeight:700,color:"#5a2d1a"}}>{t.dashTitle}</span>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <LangBtn/>
            <button onClick={handleExport} style={{padding:"6px 14px",borderRadius:20,cursor:"pointer",
              border:`1.5px solid ${exported?C.green:C.brown}`,
              background:exported?C.green+"22":C.brownLight,
              color:exported?C.green:C.brown,
              fontSize:12,fontFamily:"system-ui",fontWeight:600,transition:"all .3s"}}>
              {exported?t.exported:t.exportTop}
            </button>
          </div>
        </div>
        <div style={{padding:"0 14px"}}>
          {stats.streak>0&&(
            <div style={{background:`linear-gradient(135deg,${C.green}22,${C.green}08)`,
              border:`1.5px solid ${C.green}44`,borderRadius:16,padding:"14px 18px",marginBottom:14,
              display:"flex",alignItems:"center",gap:12}}>
              <span style={{fontSize:32}}>🎉</span>
              <div>
                <div style={{fontSize:18,fontWeight:800,color:C.green,fontFamily:"system-ui"}}>{t.streak(stats.streak)}</div>
                <div style={{fontSize:12,color:C.muted,fontFamily:"system-ui",marginTop:2}}>{t.streakSub}</div>
              </div>
            </div>
          )}
          <SecLabel>{t.overview}</SecLabel>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
            <StatCard val={stats.totalH} label={t.totalH} accent={C.accent}/>
            <StatCard val={stats.totalE} label={t.totalE} accent={C.eye}/>
            <StatCard val={stats.avgHP}  label={t.avgHP}  accent="#c47d10"/>
            <StatCard val={stats.totalM} label={t.totalM} accent="#c8a820"/>
          </div>
          <Card>
            <SecLabel>{t.trend6}</SecLabel>
            <div style={{display:"flex",alignItems:"flex-end",gap:5,height:90}}>
              {stats.monthly.map((m,i)=>{
                const isThis=i===5;
                const hH=Math.max(4,(m.hCount/maxM)*100);
                const eH=Math.max(4,(m.eCount/maxM)*100);
                const mH=Math.max(4,(m.mCount/maxM)*100);
                return(
                  <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center"}}>
                    <div style={{width:"100%",display:"flex",gap:2,alignItems:"flex-end",height:80}}>
                      <div style={{flex:1,height:`${hH}%`,borderRadius:"3px 3px 0 0",background:isThis?"#e8647a":"#f0d8d0"}}/>
                      <div style={{flex:1,height:`${eH}%`,borderRadius:"3px 3px 0 0",background:isThis?C.eye:C.eye+"44"}}/>
                      <div style={{flex:1,height:`${mH}%`,borderRadius:"3px 3px 0 0",background:isThis?"#c8a820":"#f0e088"}}/>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{display:"flex",gap:5,marginTop:6}}>
              {stats.monthly.map((m,i)=>(
                <div key={i} style={{flex:1,textAlign:"center",fontSize:10,fontFamily:"system-ui",
                  color:i===5?C.accent:C.muted,fontWeight:i===5?700:400}}>{m.label}</div>
              ))}
            </div>
            <div style={{display:"flex",gap:12,marginTop:8,justifyContent:"center"}}>
              {[["#e8647a",lang==="zh"?"頭痛":"Headache"],[C.eye,lang==="zh"?"乾眼":"Dry Eye"],["#c8a820",lang==="zh"?"心情":"Mood"]].map(([c,l])=>(
                <span key={l} style={{fontSize:11,color:C.muted,fontFamily:"system-ui",display:"flex",alignItems:"center",gap:4}}>
                  <span style={{width:10,height:10,borderRadius:2,background:c,display:"inline-block"}}/>{l}
                </span>
              ))}
            </div>
          </Card>
          <Card>
            <SecLabel>{t.dowDist}</SecLabel>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4}}>
              {stats.dowH.map((c,i)=>(
                <div key={i} title={`${t.weekdays[i]}: ${c}`} style={{height:34,borderRadius:8,
                  background:c>0?`rgba(214,77,106,${Math.min(0.9,c/maxDow*0.8+0.12)})`:"#f0e8e0"}}/>
              ))}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4,marginTop:4}}>
              {t.weekdays.map(w=>(
                <div key={w} style={{textAlign:"center",fontSize:10,color:C.muted,fontFamily:"system-ui"}}>{w}</div>
              ))}
            </div>
          </Card>
          <Card>
            <SecLabel>{t.stressCorr}</SecLabel>
            {[
              {id:"low",      label:lang==="zh"?"低":"Low",      emoji:"😌", color:"#91c98a"},
              {id:"medium",   label:lang==="zh"?"中":"Medium",   emoji:"😐", color:"#f0a830"},
              {id:"high",     label:lang==="zh"?"高":"High",     emoji:"😤", color:"#e86030"},
              {id:"very_high",label:lang==="zh"?"很高":"Very high",emoji:"🤯",color:"#c02828"},
            ].map(s=>(
              <div key={s.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                <span style={{fontSize:12,color:"#7a5a40",fontFamily:"system-ui",width:68,flexShrink:0}}>{s.emoji} {s.label}</span>
                <MiniBar val={(stats.strCounts2&&stats.strCounts2[s.id])||0} max={maxStr} color={s.color}/>
                <span style={{fontSize:12,color:C.muted,fontFamily:"system-ui",width:20,textAlign:"right",flexShrink:0}}>{(stats.strCounts2&&stats.strCounts2[s.id])||0}</span>
              </div>
            ))}
          </Card>
          <Card>
            <SecLabel>{t.hSymp}</SecLabel>
            {t.hSymps.map(s=>(
              <div key={s.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                <span style={{fontSize:12,color:"#7a5a40",fontFamily:"system-ui",width:80,flexShrink:0}}>{s.emoji} {s.label}</span>
                <MiniBar val={stats.symCounts[s.id]||0} max={maxSym} color={C.brown}/>
                <span style={{fontSize:12,color:C.muted,fontFamily:"system-ui",width:20,textAlign:"right",flexShrink:0}}>{stats.symCounts[s.id]||0}</span>
              </div>
            ))}
          </Card>
          <Card>
            <SecLabel>{t.eyeSymp}</SecLabel>
            {t.eSymps.map(s=>(
              <div key={s.id} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                <span style={{fontSize:12,color:"#2a5070",fontFamily:"system-ui",width:80,flexShrink:0}}>{s.emoji} {s.label}</span>
                <MiniBar val={stats.eyeSymCounts[s.id]||0} max={maxESym} color={C.eye}/>
                <span style={{fontSize:12,color:C.muted,fontFamily:"system-ui",width:20,textAlign:"right",flexShrink:0}}>{stats.eyeSymCounts[s.id]||0}</span>
              </div>
            ))}
          </Card>
          <Card>
            <SecLabel>{t.moodDist}</SecLabel>
            <div style={{display:"flex",gap:6,marginBottom:8}}>
              {t.moods.map(m=>{
                const cnt=stats.moodCounts[m.id]||0;
                const total=Object.values(stats.moodCounts).reduce((a,b)=>a+b,0);
                const pct=total>0?Math.round((cnt/total)*100):0;
                return(
                  <div key={m.id} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                    <div style={{
                      width:"100%",height:Math.max(4,pct*0.8),borderRadius:"4px 4px 0 0",
                      background:cnt>0?m.color:"#f0e8e0",transition:"height .4s",minHeight:4,
                    }}/>
                    <span style={{fontSize:16}}>{m.emoji}</span>
                    <span style={{fontSize:10,color:C.muted,fontFamily:"system-ui",fontWeight:700}}>{cnt}</span>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card>
            <SecLabel>{t.cycleDist}</SecLabel>
            <div style={{display:"flex",gap:6,marginBottom:8}}>
              {t.cyclePhases.map(p=>{
                const cnt=(stats.phaseCounts&&stats.phaseCounts[p.id])||0;
                const total=stats.phaseCounts?Object.values(stats.phaseCounts).reduce((a,b)=>a+b,0):0;
                const pct=total>0?Math.round((cnt/total)*100):0;
                return(
                  <div key={p.id} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                    <div style={{
                      width:"100%",height:Math.max(4,pct*0.8),borderRadius:"4px 4px 0 0",
                      background:cnt>0?p.color:"#f0e8e0",transition:"height .4s",minHeight:4,
                    }}/>
                    <span style={{fontSize:16}}>{p.emoji}</span>
                    <span style={{fontSize:10,color:C.muted,fontFamily:"system-ui",fontWeight:700}}>{cnt}</span>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card>
            <SecLabel>{t.recentRec}</SecLabel>
            {[
              ...stats.recent5H.map(([k,v])=>({k,v,type:"h"})),
              ...stats.recent5E.map(([k,v])=>({k,v,type:"e"})),
              ...stats.recent5M.map(([k,v])=>({k,v,type:"m"})),
            ].sort((a,b)=>b.k.localeCompare(a.k)).slice(0,8).map(({k,v,type})=>{
              const mDef=type==="m"?t.moods.find(m=>m.id===v.mood):null;
              return(
              <div key={k+type} style={{display:"flex",alignItems:"center",gap:10,
                padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
                <div style={{width:36,height:36,borderRadius:10,flexShrink:0,
                  background:type==="m"?(mDef?.color||"#c8a820"):levelColor(type==="h"?v.pain:v.level,type==="e")+"44",
                  display:"flex",alignItems:"center",justifyContent:"center",
                  fontSize:type==="m"?22:13,fontWeight:800,fontFamily:"system-ui",
                  color:type==="m"?"#fff":levelColor(type==="h"?v.pain:v.level,type==="e")}}>
                  {type==="m"?mDef?.emoji||"😊":(type==="h"?v.pain:v.level)}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,color:C.text}}>
                    {type==="h"?"🤕":type==="e"?"👁️":"😊"} {fmtKey(k)}
                  </div>
                  <div style={{fontSize:11,color:C.muted,fontFamily:"system-ui",marginTop:1}}>
                    {type==="m"?(mDef?.label||""):v.time||""}{type!=="m"&&v.duration?` · ${v.duration}${t.hrs}`:""}                  </div>
                </div>
              </div>
            );})}

          </Card>
          <button onClick={handleExport} style={{display:"block",width:"100%",padding:"14px",borderRadius:14,
            border:`1.5px solid ${C.brown}`,background:exported?C.green:C.brownLight,
            color:exported?"#fff":C.brown,fontSize:15,fontWeight:700,cursor:"pointer",
            fontFamily:"inherit",marginBottom:4,transition:"all .3s"}}>
            {exported?t.exported:t.exportBtn}
          </button>
          <p style={{textAlign:"center",fontSize:11,color:C.faint,fontFamily:"system-ui",marginBottom:0}}>
            {t.exportNote}
          </p>
        </div>
        <TabBar/>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  // CALENDAR
  // ════════════════════════════════════════════════════════════════════════════
  const cells=[];
  for(let i=0;i<calOffset;i++) cells.push(null);
  for(let d=1;d<=calDays;d++) cells.push(d);
  const todayKey=getTodayKey();

  const FILTER_OPTS=[
    {id:"all",     label:t.filterAll, emoji:"🗓️"},
    {id:"headache",label:t.filterH,   emoji:"🤕"},
    {id:"eye",     label:t.filterE,   emoji:"👁️"},
    {id:"mood",    label:t.filterM,   emoji:"😊"},
    {id:"stress",  label:t.filterS,   emoji:"😤"},
    {id:"cycle",   label:t.filterC,   emoji:"🌸"},
  ];
  const activeFilter=FILTER_OPTS.find(f=>f.id===calFilter);
  const dispCount=calFilter==="all"?mHCount+mECount+mMCount+mSCount+mCCount
    :calFilter==="headache"?mHCount
    :calFilter==="eye"?mECount
    :calFilter==="mood"?mMCount
    :calFilter==="stress"?mSCount:mCCount;

  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(160deg,#fef9f4,#fdf4ee)",
      fontFamily:"Georgia,serif",color:C.text,maxWidth:430,margin:"0 auto",paddingBottom:90}}>

      {/* Header */}
      <div style={{padding:"20px 20px 10px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <span style={{fontSize:22,fontWeight:700,color:"#5a2d1a"}}>{t.calendarTitle}</span>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {/* Save status indicator */}
          {saveStatus==="saving"&&<span style={{fontSize:11,color:C.muted,fontFamily:"system-ui"}}>⏳</span>}
          {saveStatus==="saved"&&<span style={{fontSize:11,color:C.green,fontFamily:"system-ui"}}>✓ 已儲存</span>}
          {saveStatus==="error"&&<span style={{fontSize:11,color:C.accent,fontFamily:"system-ui"}}>⚠️ 儲存失敗</span>}
          <LangBtn/>
          {dispCount>0&&(
            <span style={{
              background:calFilter==="eye"?C.eye:calFilter==="mood"?"#c8a820":C.accent,
              color:"#fff",borderRadius:20,fontSize:12,padding:"3px 10px",fontFamily:"system-ui",fontWeight:700}}>
              {t.thisMonth(dispCount)}
            </span>
          )}
        </div>
      </div>

      {/* Filter + month nav */}
      <div style={{display:"flex",alignItems:"center",padding:"0 16px 12px",gap:8}}>
        <button onClick={prevMonth} style={{background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:10,
          width:36,height:36,fontSize:20,cursor:"pointer",color:C.brown,
          display:"flex",alignItems:"center",justifyContent:"center"}}>‹</button>
        <span style={{flex:1,textAlign:"center",fontSize:18,fontWeight:700,color:"#5a2d1a"}}>
          {t.yearMonth(year,month,t.months)}
        </span>
        <button onClick={nextMonth} style={{background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:10,
          width:36,height:36,fontSize:20,cursor:"pointer",color:C.brown,
          display:"flex",alignItems:"center",justifyContent:"center"}}>›</button>
        {/* Filter dropdown */}
        <div style={{position:"relative"}}>
          <button onClick={()=>setShowFilter(s=>!s)} style={{
            padding:"5px 8px",borderRadius:10,border:`1.5px solid ${C.border}`,background:C.card,
            fontSize:12,fontFamily:"system-ui",cursor:"pointer",color:C.brown,
            display:"flex",alignItems:"center",gap:3}}>
            <span>{activeFilter?.emoji}</span>
            <span style={{fontSize:10}}>{showFilter?"▲":"▼"}</span>
          </button>
          {showFilter&&(
            <div style={{position:"absolute",right:0,top:"calc(100% + 4px)",background:C.card,
              borderRadius:12,border:`1.5px solid ${C.border}`,boxShadow:"0 4px 16px rgba(0,0,0,0.12)",
              zIndex:100,overflow:"hidden",minWidth:140}}>
              {FILTER_OPTS.map(f=>(
                <button key={f.id} onClick={()=>{setCalFilter(f.id);setShowFilter(false);}} style={{
                  display:"block",width:"100%",padding:"10px 14px",
                  background:calFilter===f.id?"#f0e8e0":C.card,
                  border:"none",cursor:"pointer",fontSize:13,
                  fontFamily:"system-ui",color:C.text,textAlign:"left",
                  fontWeight:calFilter===f.id?700:400}}>
                  {f.emoji} {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weekday labels */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",padding:"0 8px"}}>
        {t.weekdays.map(w=>(
          <div key={w} style={{textAlign:"center",fontSize:10,color:C.muted,
            padding:"4px 0 6px",fontFamily:"system-ui",fontWeight:700,letterSpacing:.3}}>{w}</div>
        ))}
      </div>

      {/* Day grid — clean 4-dot design */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",padding:"0 8px 12px",gap:3}}>
        {cells.map((d,i)=>{
          if(!d) return <div key={`_${i}`} style={{aspectRatio:"1"}}/>;
          const k=dkey(year,month,d);
          const hRec=hRecs[k],eRec=eRecs[k],mRec=mRecs[k],sRec=sRecs[k],cRec=cRecs[k];
          const hasH=!!hRec,hasE=!!eRec,hasM=!!mRec,hasS=!!sRec,hasC=!!cRec;
          const isToday=k===todayKey;
          const isNoH=hasH&&hRec.pain===-1;

          const isAll=calFilter==="all";
          const showH=calFilter==="headache"&&hasH;
          const showE=calFilter==="eye"&&hasE;
          const showM=calFilter==="mood"&&hasM;
          const showS=calFilter==="stress"&&hasS;
          const showC=calFilter==="cycle"&&hasC;

          // ── Heat map colours ────────────────────────────────────────────
          // Single-filter: fill entire cell with colour at opacity = level/10
          // No-headache = solid green tint
          // Mood/stress = fixed colour at fixed opacity
          const STRESS_COLORS={low:"#91c98a",medium:"#f0a830",high:"#e86030",very_high:"#c02828"};
          const STRESS_EMOJIS={low:"😌",medium:"😐",high:"😤",very_high:"🤯"};
          const MOOD_IDX={great:0,good:1,ok:2,low:3,bad:4};

          let bg="#f0ece8", border="2px solid transparent", centerContent=null;

          // Today ring (only in all-mode or when no record)
          const noRecordToday=!hasH&&!hasE&&!hasM&&!hasS;
          if(isToday&&noRecordToday) border=`2px solid ${C.accent}`;

          if(showH){
            if(isNoH){
              bg="#3a8c6a44"; border="2px solid #3a8c6a88";
              centerContent=<span style={{fontSize:13}}>✅</span>;
            } else {
              // Heat map: opacity 0.15 (pain=1) → 0.85 (pain=10)
              const op=Math.round(15+(hRec.pain-1)*7.8);
              bg=levelColor(hRec.pain)+op.toString(16).padStart(2,"0");
              border=`2px solid ${levelColor(hRec.pain)}99`;
              centerContent=<span style={{fontSize:14,fontWeight:900,
                color:hRec.pain>=6?"rgba(255,255,255,0.95)":"rgba(80,40,20,0.85)",
                fontFamily:"system-ui",lineHeight:1}}>{hRec.pain}</span>;
            }
          }
          if(showE){
            const op=Math.round(15+(eRec.level-1)*7.8);
            bg=levelColor(eRec.level,true)+op.toString(16).padStart(2,"0");
            border=`2px solid ${levelColor(eRec.level,true)}99`;
            centerContent=<span style={{fontSize:14,fontWeight:900,
              color:eRec.level>=6?"rgba(255,255,255,0.95)":"rgba(20,50,80,0.85)",
              fontFamily:"system-ui",lineHeight:1}}>{eRec.level}</span>;
          }
          if(showM){
            const mDef=t.moods.find(m=>m.id===mRec?.mood);
            const mOpacity=["great","good","ok","low","bad"].indexOf(mRec?.mood);
            // great=lightest (30%), bad=darkest (80%)
            const mOp=[0x4c,0x60,0x80,0xa0,0xcc][Math.max(0,mOpacity)];
            bg=(mDef?.color||"#c8a820")+mOp.toString(16).padStart(2,"0");
            border=`2px solid ${mDef?.color||"#c8a820"}`;
            centerContent=<span style={{fontSize:20}}>{mDef?.emoji}</span>;
          }
          if(showS){
            const sColor=STRESS_COLORS[sRec.level]||"#e86030";
            const sOp={low:0x40,medium:0x70,high:0xa0,very_high:0xd0}[sRec.level]||0x80;
            bg=sColor+sOp.toString(16).padStart(2,"0");
            border=`2px solid ${sColor}`;
            centerContent=<span style={{fontSize:20}}>{STRESS_EMOJIS[sRec.level]||"😤"}</span>;
          }

          if(showC){
            const pDef=t.cyclePhases.find(p=>p.id===cRec.phase);
            bg=(pDef?.color||"#d64d6a")+"33"; border=`2px solid ${pDef?.color||"#d64d6a"}88`;
            centerContent=<span style={{fontSize:20}}>{pDef?.emoji||"🌸"}</span>;
          }

          // All mode: 5 fixed indicator bars (H | E | M | S | C)
          const dots=[
            {color:isNoH?C.green:hasH?levelColor(hRec.pain):"#ddd8d4", active:hasH},
            {color:hasE?levelColor(eRec.level,true):"#ddd8d4", active:hasE},
            {color:hasM?(t.moods.find(m=>m.id===mRec?.mood)?.color||"#c8a820"):"#ddd8d4", active:hasM},
            {color:hasS?({low:"#91c98a",medium:"#f0a830",high:"#e86030",very_high:"#c02828"}[sRec?.level]||"#e86030"):"#ddd8d4", active:hasS},
            {color:hasC?(t.cyclePhases.find(p=>p.id===cRec?.phase)?.color||"#d64d6a"):"#ddd8d4", active:hasC},
          ];
          const anyRecord=hasH||hasE||hasM||hasS||hasC;

          return(
            <div key={k} onClick={()=>openDay(d)} style={{
              aspectRatio:"1",borderRadius:10,cursor:"pointer",
              background:isAll?(isToday?"#f5e8ec":anyRecord?"#f8f4f0":"#f0ece8"):bg,
              border:isAll?(isToday?`2px solid ${C.accent}`:"2px solid transparent"):border,
              display:"flex",flexDirection:"column",alignItems:"center",
              padding:"4px 3px 4px",boxSizing:"border-box",
            }}>
              {/* Date number */}
              <span style={{
                fontSize:11,fontWeight:isToday?800:anyRecord?600:400,
                color:isToday?C.accent:anyRecord?"#3a2a1e":C.faint,
                lineHeight:1,fontFamily:"system-ui",alignSelf:"flex-start",paddingLeft:1,
              }}>{d}</span>

              {/* Center: single-filter mode shows level/emoji */}
              {!isAll&&(
                <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center"}}>
                  {centerContent}
                </div>
              )}

              {/* All mode: spacer + 4 dots */}
              {isAll&&<div style={{flex:1}}/>}
              {isAll&&(
                <div style={{display:"flex",gap:2,justifyContent:"center",width:"100%"}}>
                  {dots.map((dot,di)=>(
                    <div key={di} style={{
                      flex:1,height:4,borderRadius:2,
                      background:dot.active?dot.color:"#ddd8d4",
                    }}/>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend — simple, just 4 type icons */}
      <div style={{display:"flex",alignItems:"center",gap:16,padding:"0 16px 16px",flexWrap:"wrap"}}>
        {calFilter==="all"&&(
          <>
            <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",display:"flex",alignItems:"center",gap:4}}>
              <span style={{width:16,height:4,borderRadius:2,background:C.accent,display:"inline-block"}}/>🤕 {lang==="zh"?"頭痛":"Headache"}
            </span>
            <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",display:"flex",alignItems:"center",gap:4}}>
              <span style={{width:16,height:4,borderRadius:2,background:C.eye,display:"inline-block"}}/>👁️ {lang==="zh"?"乾眼":"Dry Eye"}
            </span>
            <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",display:"flex",alignItems:"center",gap:4}}>
              <span style={{width:16,height:4,borderRadius:2,background:"#7cc45a",display:"inline-block"}}/>😊 {lang==="zh"?"心情":"Mood"}
            </span>
            <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",display:"flex",alignItems:"center",gap:4}}>
              <span style={{width:16,height:4,borderRadius:2,background:"#e86030",display:"inline-block"}}/>😤 {lang==="zh"?"壓力":"Stress"}
            </span>
            <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui",display:"flex",alignItems:"center",gap:4}}>
              <span style={{width:16,height:4,borderRadius:2,background:"#d64d6a",display:"inline-block"}}/>🌸 {lang==="zh"?"週期":"Cycle"}
            </span>
          </>
        )}
        {calFilter!=="all"&&(
          <span style={{fontSize:11,color:C.muted,fontFamily:"system-ui"}}>
            {lang==="zh"?"顏色越深表示程度越高":"Darker = more severe / intense"}
          </span>
        )}
      </div>

      {/* Empty state */}
      {!cells.some(d=>{
        if(!d)return false;
        const k=dkey(year,month,d);
        if(calFilter==="all") return !!(hRecs[k]||eRecs[k]||mRecs[k]||sRecs[k]||cRecs[k]);
        if(calFilter==="headache") return !!hRecs[k];
        if(calFilter==="eye") return !!eRecs[k];
        if(calFilter==="mood") return !!mRecs[k];
        if(calFilter==="stress") return !!sRecs[k];
        return !!cRecs[k];
      })&&(
        <div style={{textAlign:"center",padding:"30px 24px",color:C.faint,fontSize:15,lineHeight:1.6}}>
          {t.noRecord}<br/><span style={{fontSize:13}}>{t.noRecordHint}</span>
        </div>
      )}

      {showFilter&&<div style={{position:"fixed",inset:0,zIndex:99}} onClick={()=>setShowFilter(false)}/>}
      <TabBar/>
    </div>
  );
}
