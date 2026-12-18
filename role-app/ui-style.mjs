export const dashboardStyles = `
:root { color-scheme:light; font-family:Inter, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif; background:#f3f6f6; color:#183540; line-height:1.55; }
* { box-sizing:border-box; }
body { margin:0; --accent:#176964; --deep:#103d42; --wash:#e9f4f0; --line:#d8e2e2; --muted:#526a71; }
body[data-role=instructor] { --accent:#315a83; --deep:#203f61; --wash:#edf3f9; }
body[data-role=admin] { --accent:#6c4d73; --deep:#47364e; --wash:#f4eef5; }
a { color:inherit; } button, input, select, textarea { font:inherit; }
button, .rail a { -webkit-tap-highlight-color:transparent; }
button { cursor:pointer; } button:disabled, input:disabled, select:disabled { cursor:default; opacity:.58; }
[hidden] { display:none!important; }
:focus-visible { outline:3px solid #af641a; outline-offset:3px; }
.skip-link { position:fixed; top:-100px; left:10px; z-index:4; background:#fff; padding:12px; } .skip-link:focus { top:8px; }
.shell { display:grid; grid-template-columns:226px minmax(0,1fr); min-height:100vh; }
.rail { background:#102e3b; color:#f6fbfc; display:flex; align-self:start; height:100dvh; position:sticky; top:0; padding:34px 18px 22px; flex-direction:column; gap:44px; }
.rail a { text-decoration:none; } .brand { display:flex; align-items:center; gap:11px; padding:0 9px; font-size:23px; line-height:1.1; font-weight:800; width:fit-content; }
.brand small { display:block; color:#b0cbd1; font:600 11px/1.6 system-ui,sans-serif; letter-spacing:.03em; }
.brand-mark { width:40px; height:40px; display:grid; place-content:center; border-radius:13px 13px 13px 3px; background:#a9e5d2; color:#164139; font:italic 800 34px/1 Georgia,serif; }
nav { display:grid; gap:5px; } nav a { min-height:44px; display:flex; align-items:center; padding:9px 15px; color:#cee0e4; font-size:14px; font-weight:600; border-radius:6px; }
nav a:hover,.rail-foot a:hover { color:white; text-decoration:underline; text-underline-offset:4px; } nav .nav-current { color:white; background:#284b57; box-shadow:inset 3px 0 #a9e5d2; }
.rail-foot { margin-top:auto; border-top:1px solid #38515c; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:16px 8px 2px; font-size:12px; color:#c3d6dc; }.rail-foot a { display:inline-flex; align-items:center; min-height:36px; }
main { width:100%; max-width:1310px; margin:0 auto; padding:28px clamp(20px,4.5vw,76px) 64px; min-width:0; }
.topline { font-size:13px; font-weight:600; color:var(--muted); border-bottom:1px solid var(--line); padding-bottom:14px; } .topline span span { color:#789097; padding:0 5px; }
.hero { padding:30px 0 25px; border-left:0; } .hero h1 { font-size:clamp(29px,3.5vw,44px); line-height:1.22; letter-spacing:-.06em; color:var(--deep); margin:0; }
.hero p { margin:9px 0 0; color:var(--muted); font-size:15px; } h1,h2,h3,legend { word-break:keep-all; overflow-wrap:anywhere; }
.panel { background:#fff; border:1px solid var(--line); border-radius:13px; padding:clamp(18px,2.8vw,34px); margin:0 0 20px; scroll-margin:16px; }
.work { border-top:3px solid var(--accent); } .section-head, .session-row, .actions { display:flex; gap:12px; align-items:center; flex-wrap:wrap; } .section-head, .session-row { justify-content:space-between; }
.section-head { align-items:flex-start; margin-bottom:20px; } h2 { margin:0; font-size:clamp(20px,2.5vw,25px); line-height:1.4; letter-spacing:-.045em; }
h3 { margin:0; font-size:18px; letter-spacing:-.03em; } .section-head p,.memory-grid section>p,.coach>p { margin:5px 0 0; font-size:14px; color:var(--muted); }
.source-chip,.count { display:inline-flex; align-items:center; border-radius:5px; padding:5px 9px; color:var(--deep); background:var(--wash); font-size:12px; font-weight:700; }
button { border:1px solid #a6b8ba; border-radius:6px; padding:8px 14px; background:#fff; color:var(--deep); font-weight:650; font-size:14px; min-height:42px; }
button:not(:disabled):hover { border-color:var(--accent); background:var(--wash); }.primary { background:var(--accent); color:white; border-color:var(--accent); }
.primary:not(:disabled):hover { background:var(--deep); color:white; }.secondary { padding-inline:12px; min-height:38px; }
label { display:grid; gap:5px; font-size:13px; font-weight:700; color:#304c57; } input,select,textarea { width:100%; min-width:0; color:#183540; background:#fff; border:1px solid #a8babd; border-radius:6px; font-size:15px; font-weight:400; padding:10px 12px; }
select { min-height:44px; padding-right:24px; } textarea { resize:vertical; min-height:72px; } input::placeholder,textarea::placeholder { color:#5b727a; }
.pick-form,.form-pair { display:grid; gap:14px; align-items:end; } .pick-form { grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto; padding:18px; border-radius:8px; background:var(--wash); }
.form-pair { grid-template-columns:minmax(140px,1fr) minmax(0,2.4fr); } .record-form,.memory form { display:grid; gap:14px; } .actions { margin:0; } .actions>* { max-width:100%; }
.note,.inline-status,.session-row { color:var(--muted); font-size:13px; } .note { margin:12px 0 0; } .inline-status { overflow-wrap:anywhere; margin:8px 0; } .inline-status:empty,.note:empty { display:none; }.error { color:#a43128; }
hr { border:0; border-top:1px solid var(--line); margin:24px 0; } .compact { align-items:center; margin-bottom:14px; } .question-field { padding:0; margin:0; border:0; min-width:0; }
.question-field legend { padding:0; font-weight:700; font-size:17px; margin-bottom:10px; } .context { background:#f5f8f8; border-left:3px solid #aec4c3; padding:8px 12px; white-space:pre-line; }
.choice { display:flex; align-items:flex-start; gap:10px; padding:10px 12px; border:1px solid var(--line); border-radius:6px; margin:6px 0; min-height:44px; font-size:14px; font-weight:500; cursor:pointer; }
.choice:has(:checked) { border-color:var(--accent); background:var(--wash); }.choice input { flex:0 0 auto; width:16px; height:16px; margin:3px 0; accent-color:var(--accent); }
#move-question { margin:15px 0 0; }.coach { margin-top:20px; padding:18px; background:var(--wash); border-radius:8px; } .coach .actions { margin:12px 0; }
.coach-form { display:flex; gap:9px; align-items:end; } .coach-form label { flex:1; } .reply h4 { margin:10px 0 3px; font-size:13px; } .related { margin:4px 0; padding-left:18px; color:var(--muted); font-size:13px; overflow-wrap:anywhere; }
.reply,.result-note { margin:12px 0 0; padding:12px 14px; border-left:3px solid var(--accent); background:#f6f9f8; font-size:14px; }.reply { background:white; } .reply p { margin:5px 0; white-space:pre-line; overflow-wrap:anywhere; } .reply small { color:var(--muted); }
.memory-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:22px; margin-top:23px; } .memory-grid section { min-width:0; border-top:1px solid var(--line); padding-top:15px; } .memory-grid h3 { font-size:16px; }
.memory-list { list-style:none; margin:14px 0 0; padding:0; } .memory-list li { border-bottom:1px solid var(--line); padding:11px 0; }.memory-list li>p { margin:0; white-space:pre-line; overflow-wrap:anywhere; font-size:14px; } .memory-list .meta { margin-top:6px; display:flex; align-items:center; justify-content:space-between; gap:8px; }
.meta time { font-size:12px; color:var(--muted); }.text-button { background:transparent; border-color:transparent; padding:4px; min-height:32px; text-decoration:underline; text-underline-offset:3px; }.empty { color:var(--muted); font-size:13px; }
.session-row { margin-top:22px; border-top:1px solid var(--line); padding-top:15px; }.table-wrap { max-width:100%; overflow-x:auto; }.catalog { width:100%; border-collapse:collapse; font-size:14px; margin:8px 0 12px; }.catalog td,.catalog th { text-align:left; border-bottom:1px solid var(--line); padding:8px; }.catalog thead,.catalog tfoot { background:var(--wash); color:var(--deep); }.catalog caption { text-align:left; font-weight:700; padding:4px 0 8px; }
#practice-progress { display:block; appearance:auto; accent-color:var(--accent); width:100%; height:7px; margin:0 0 18px; border:0; }
@media(max-width:820px) { .shell { display:block; } .rail { position:static; height:auto; flex-direction:row; align-items:center; flex-wrap:wrap; gap:12px 20px; padding:12px max(16px,4vw); } .brand { padding:0; font-size:20px; }.brand-mark { height:34px; width:34px; font-size:28px; } .brand small { font-size:10px; } .rail nav { order:3; width:100%; display:flex; flex-wrap:wrap; gap:4px; } nav a { padding:6px 10px; min-height:38px; font-size:13px; } nav .nav-current { box-shadow:inset 0 -2px #a9e5d2; } .rail-foot { margin:0 0 0 auto; padding:0; border:0; } main { padding:22px max(16px,4vw) 44px; } .hero { padding:23px 0; } }
@media(max-width:580px) { .coach-form { flex-wrap:wrap; } .coach-form label { flex-basis:100%; } .rail-foot { font-size:11px; } .section-head { gap:8px; margin-bottom:14px; } .memory-grid,.form-pair { grid-template-columns:1fr; gap:14px; } .pick-form { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; padding:12px; }.pick-form button { grid-column:1/-1; }.panel { border-radius:9px; } .hero p { font-size:14px; }.coach { padding:12px; }.coach .actions { gap:7px; }.coach button { font-size:13px; padding:7px 10px; } }
`;
