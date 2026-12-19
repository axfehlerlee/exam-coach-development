import { notices } from './ui-kit.mjs';

export const dashboardStyles = '/*!\n'+notices+'\n*/\n'+String.raw`
:root {
  --paper:#fff; --canvas:#f5f7fc; --ink:#192440; --muted:#576782; --line:#dfe5f0;
  --accent:#4a50cf; --deep:#383eaf; --tint:#eef0ff; --round:18px;
  --gap:clamp(16px,1.55vw,24px); --pad:clamp(20px,1.85vw,28px);
  font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Apple SD Gothic Neo","Malgun Gothic",sans-serif;
  color:var(--ink); background:var(--canvas); letter-spacing:-.025em;
}
* {box-sizing:border-box}
[hidden],.note:empty,.inline-status:empty {display:none!important}
body,h1,h2,h3,h4,p,ul,fieldset {margin:0}
body {word-break:keep-all;overflow-wrap:anywhere}
h1,h2,h3,h4,strong {font-weight:700;line-height:1.4}
h1 {font-size:clamp(26px,2.2vw,34px);letter-spacing:-.046em}
h2 {display:flex;align-items:center;gap:9px;font-size:20px;letter-spacing:-.035em}
h3 {font-size:17px}
p,.note,.inline-status,.session-row {color:var(--muted);font-size:14px}
p {margin-top:5px}
a {color:inherit;text-decoration:none}
button,input,select,textarea {font:inherit;letter-spacing:inherit;color:inherit;background:var(--paper);border:1px solid #cfd7e6;border-radius:10px;min-width:0}
button,a {touch-action:manipulation}
button {cursor:pointer;padding:10px 16px;min-height:44px;font-size:14px;font-weight:600;transition:background-color .15s,border-color .15s}
button:hover:enabled {background:var(--canvas);border-color:#acb6cb}
button:disabled,input:disabled,select:disabled {opacity:.6;cursor:default}
.primary {background:var(--accent);color:white;border-color:var(--accent);padding-inline:22px}
.primary:hover:enabled {background:var(--deep);border-color:var(--deep)}
.secondary {color:#485776;background:#fafbff;padding:6px 12px;min-height:36px;border-color:var(--line);font-size:13px;white-space:nowrap}
.text-button {border:0;padding:5px 7px;min-height:34px;background:transparent;color:var(--accent)}
.text-button[data-memory-action=delete] {color:var(--muted)}
:focus-visible {outline:3px solid #737af6;outline-offset:3px}
section,main,legend {scroll-margin-top:22px}
.skip-link,.sr {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.skip-link:focus {width:auto;height:auto;clip-path:none;z-index:5;padding:10px;background:white}
.icon {display:block;width:21px;height:21px;flex:none}
h2 .icon {color:var(--accent);width:23px;height:23px}
.shell {display:grid;grid-template-columns:clamp(216px,17vw,264px) minmax(0,1fr)}
.rail {position:sticky;top:0;display:flex;flex-direction:column;height:100vh;height:100dvh;overflow:auto;padding:32px 18px 22px;border-right:1px solid var(--line);background:white}
.brand,.rail-foot span,.rail-foot a,nav a,.today {display:flex;align-items:center;gap:11px}
.brand {font-size:23px;font-weight:800;letter-spacing:-.05em;margin:0 8px 42px;white-space:nowrap}
.brand small {font-size:12px;color:var(--muted);font-weight:500;letter-spacing:0;margin-left:-5px}
.brand-mark,.symbol {display:grid;place-items:center;background:var(--tint);color:var(--accent);border-radius:12px;width:44px;height:44px}
.brand-mark {width:38px;height:38px;color:#fff;background:linear-gradient(135deg,#7478fc,#4248c7);box-shadow:0 4px 10px #4a50cf29}
.brand-mark .icon {width:29px;height:29px}
nav .narrow {display:none}
nav {display:grid;gap:6px}
nav a,.rail-foot a,.rail-foot span {padding:12px 14px;color:var(--muted);font-size:15px;font-weight:550;border-radius:11px}
nav a:hover,.rail-foot a:hover {background:var(--canvas)}
nav .nav-current {background:var(--tint);color:var(--deep);font-weight:700}
.rail-foot {margin-top:auto;padding-top:14px;border-top:1px solid var(--line)}
.rail-foot span {color:var(--ink);font-weight:700}
main {min-width:0;width:100%;max-width:1480px;margin:0 auto;padding:clamp(28px,3vw,52px) clamp(22px,3.2vw,58px) 56px}
.hero,.section-head,.session-row,.meta {display:flex;align-items:center;justify-content:space-between;gap:12px}
.hero {margin-bottom:26px}
.hero p {font-size:15px}
.today {color:var(--muted);font-size:14px;white-space:nowrap;gap:8px}
.today .icon {width:18px}
.panel,.course,.metric-card,.datagrid {padding:var(--pad);background:white;border:1px solid var(--line);border-radius:var(--round);box-shadow:0 3px 9px #223d7505}
.panel,.desk>*,.overview>*,form>* {min-width:0}
.overview,.desk,.memory-grid,.form-pair,.pick-form,.coach-form {display:grid;gap:var(--gap)}
.overview {grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:var(--gap)}
.symbol .icon {width:24px;height:24px}
.overview>:nth-child(2) .symbol {color:#14766d;background:#e2f6f2}
.overview>:nth-child(3) .symbol {color:#8053bd;background:#f4eeff}
.course {display:grid;grid-template-columns:44px 1fr auto;align-items:center;text-align:left;gap:3px 14px}
.course .symbol {grid-row:1/3}
.course strong {font-size:18px}
.course .tick {grid-column:3;grid-row:1/3;visibility:hidden;color:var(--accent)}
.course .summary {font-size:13px;color:var(--muted);font-weight:500}
.course progress {grid-column:1/-1;margin:15px 0 0}
.course[aria-pressed=true] {border-color:#7479eb;box-shadow:inset 0 0 0 1px #7479eb;background:#fcfcff}
.course[aria-pressed=true] .tick {visibility:visible}
.course:hover:enabled {background:#f9faff;border-color:#7479eb}
progress {display:block;appearance:none;width:100%;height:6px;border:0;border-radius:8px;overflow:hidden;background:#e8ecf6;accent-color:var(--accent)}
progress::-webkit-progress-bar {background:#e8ecf6}
progress::-webkit-progress-value {border-radius:8px;background:var(--accent)}
progress::-moz-progress-bar {border-radius:8px;background:var(--accent)}
/* TailAdmin metric-card.tsx adapted for instructor-owned counts */
.metric-card,.datagrid-item {display:flex;align-items:center;gap:16px}
.metric-card {border-radius:16px;padding:20px}
.metric-card .symbol {width:48px;height:48px}
/* Tabler datagrid and responsive tables */
.datagrid {--datagrid-padding:var(--gap);--datagrid-item-width:150px;--datagrid-title-margin-bottom:3px;
  grid-template-columns:repeat(auto-fit,minmax(var(--datagrid-item-width),1fr));gap:var(--datagrid-padding)}
.datagrid-item+.datagrid-item {border-left:1px solid var(--line);padding-left:var(--pad)}
.datagrid-title {font-size:14px;color:var(--muted);font-weight:550;margin-bottom:var(--datagrid-title-margin-bottom,3px)}
.datagrid-content {margin:0;font-size:14px}
.datagrid-content strong {font-size:26px;margin-right:5px;font-variant-numeric:tabular-nums}
.table-wrap {overflow:auto;border:1px solid var(--line);border-radius:12px;margin:18px 0 0}
.catalog {width:100%;border-collapse:collapse;font-size:14px;text-align:center;font-variant-numeric:tabular-nums}
.catalog caption {padding:10px;font-weight:600}
.catalog th,.catalog td {padding:13px 10px;white-space:nowrap}
.catalog tr+tr,.catalog tbody {border-top:1px solid var(--line)}
.catalog thead th {color:var(--muted);background:var(--canvas);font-size:13px}
.table-responsive .table {margin-bottom:0}
.table-vcenter>:not(caption)>*>* {vertical-align:middle}
.table tbody td:last-child {color:var(--deep);font-weight:650;background:#f9faff}
.desk {grid-template-columns:minmax(0,1.75fr) minmax(315px,1fr);align-items:start;margin-bottom:var(--gap)}
body[data-role=admin] #workspace {grid-column:1/-1}
.section-head {align-items:flex-start;margin-bottom:20px}
.compact {align-items:center;margin-bottom:14px}
.side .memory-list {max-height:460px;overflow:auto}
.desk:has(#practice-area[hidden]) #history {align-self:stretch}
label {display:grid;gap:7px;font-size:14px;font-weight:600;min-width:0}
input:not([type=radio]),select,textarea {display:block;width:100%;padding:10px 12px;font-weight:400;min-height:46px;font-size:15px}
textarea {resize:vertical}
input::placeholder,textarea::placeholder {color:#728099}
select {appearance:none;background:white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23576782' stroke-width='1.7'%3E%3Cpath d='M3 6l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 12px center;padding-right:36px}
#record-filter {font-size:14px;min-height:36px;padding-block:6px}
.pick-form,.coach-form,.form-pair {gap:14px;align-items:end}
.pick-form {grid-template-columns:minmax(138px,1fr) minmax(152px,1.1fr) auto}
.pick-form button,.coach-form button {min-height:46px}
.form-pair {grid-template-columns:minmax(150px,.7fr) minmax(0,1.4fr)}
.record-form {display:grid;gap:16px}
.actions {display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:16px}
.record-form .actions {margin:0}
.note:not(:empty),.inline-status:not(:empty) {margin-top:10px}
.error {color:#ae293a}
.source-chip,.count {font-size:13px;line-height:1.5;color:var(--deep);border-radius:8px;background:var(--tint);padding:4px 9px;white-space:nowrap}
.memory-grid {grid-template-columns:repeat(2,minmax(0,1fr));margin-top:24px;padding-top:22px;border-top:1px solid var(--line)}
.memory-list {list-style:none;padding:0;margin:14px 0 0;display:grid;gap:10px}
.memory-list li {padding:14px;border-radius:12px;background:var(--canvas);min-width:0}
.memory-list p,.reply p,.context {white-space:pre-wrap;line-height:1.65;color:var(--ink);margin:0}
.memory-list .empty {text-align:center;padding:24px 12px;border:1px dashed #d5ddec;color:var(--muted);background:#fafbfe;font-size:14px}
.meta {gap:4px;margin-top:6px;font-size:12px;color:var(--muted);flex-wrap:wrap}
.meta time {margin-right:auto}
.meta button {font-size:13px}
.session-row {margin-top:18px;flex-wrap:wrap}
hr {border:0;border-top:1px solid var(--line);margin:24px 0}
fieldset {min-width:0;border:0;padding:0}
legend {padding:0;margin:24px 0 12px;line-height:1.65;font-size:18px;font-weight:650;width:100%;float:left}
legend+* {clear:both}
.context {margin-bottom:12px}
.choice {display:flex;align-items:flex-start;gap:10px;margin-top:9px;padding:13px 14px;border-radius:12px;border:1px solid var(--line);font-weight:450;font-size:16px;cursor:pointer}
.choice input {width:18px;height:18px;flex:none;margin:3px 0 0;accent-color:var(--accent)}
.choice:hover {background:var(--canvas)}
.choice:has(:checked) {background:var(--tint);border-color:#777ceb}
.result-note,.coach {margin-top:18px;background:#f3f5ff;border-radius:14px;padding:18px;color:var(--ink)}
.coach-form {grid-template-columns:1fr auto;margin-top:16px}
.reply {margin-top:16px;padding:15px;background:white;border-radius:12px}
.reply p,.reply h4,.related {margin-top:9px}
.reply small,.related {color:var(--muted)}
.related {padding-left:18px;font-size:14px}
@media(min-width:1200px){
  .metric-card {padding:24px}
  #memory-form {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:14px}
  #memory-form .form-pair {grid-template-columns:210px minmax(0,1fr)}
  #memory-form .actions {margin:0}
  #memory-form button {min-height:46px}
  #save-status:not(:empty) {max-width:190px}
}
@media(max-width:1199px){
  .pick-form {grid-template-columns:1fr 1fr}
  .pick-form button {grid-column:1/-1}
  .course {gap:3px 9px;padding:16px}
  .course strong {font-size:16px}
  .desk {grid-template-columns:minmax(0,1.5fr) minmax(285px,1fr)}
}
@media(max-width:1060px){
  .shell {display:block}
  .rail {height:auto;position:static;display:grid;grid-template-columns:auto 1fr;border:0;border-bottom:1px solid var(--line);padding:14px 22px 10px;gap:10px}
  .rail-foot {margin:0;display:flex;align-items:center;justify-self:end;padding:0;border:0}
  .rail-foot a,.rail-foot span {font-size:14px;gap:6px;padding:9px}
  .brand {margin:0}
  nav {grid-column:1/-1;grid-row:2;display:flex;overflow:auto}
  nav a {padding:9px 13px;white-space:nowrap;font-size:14px;gap:6px}
  .hero {margin-bottom:20px}
}
@media(max-width:800px){
  .desk {grid-template-columns:minmax(0,1fr)}
  .today {display:none}
  .course {grid-template-columns:36px 1fr;position:relative}
  .course .symbol {width:36px;height:36px}
  .course .tick {display:none}
  .metric-card,.datagrid-item {gap:10px}
  .metric-card {padding:16px}
  .pick-form {grid-template-columns:1fr 1.1fr auto}
  .pick-form button {grid-column:auto}
}
@media(max-width:680px){
  :root {--gap:14px;--pad:18px;--round:15px}
  .rail {padding:12px 14px 8px}
  .rail-foot a,.rail-foot span {font-size:13px;padding:6px}
  .brand {font-size:21px;gap:8px}
  .brand-mark {width:34px;height:34px}
  .brand small,.rail-foot span .icon,nav .icon {display:none}
  nav {gap:2px;flex-wrap:wrap;justify-content:space-between}
  nav .narrow {display:block}
  nav .wide {display:none}
  nav a {justify-content:center;flex:1 0 auto}
  nav a {padding:10px 6px;font-size:13px;border-radius:8px}
  main {padding:22px 14px 36px}
  h2 {font-size:18px}
  .hero p,.section-head p {font-size:14px}
  .overview:not(.metrics,.datagrid),.memory-grid,.form-pair,.coach-form {grid-template-columns:minmax(0,1fr)}
  .course {grid-template-columns:36px 1fr auto;gap:5px 10px;padding:12px 14px}
  .course .summary {grid-column:3;grid-row:1}
  .course progress {grid-column:2/-1;grid-row:2;margin:0;height:5px}
  .course[aria-pressed=true] strong {color:var(--deep)}
  .overview {gap:9px}
  .datagrid,.metrics {grid-template-columns:repeat(3,minmax(0,1fr))}
  .datagrid {padding:14px 7px;gap:0}
  .metric-card,.datagrid-item {display:grid;justify-items:center;text-align:center;gap:8px}
  .datagrid-item+.datagrid-item {padding:0}
  .metric-card {padding:13px 2px}
  .metric-card .symbol,.datagrid-item .symbol {width:34px;height:34px;border-radius:10px}
  .symbol .icon {width:21px;height:21px}
  .datagrid-title {font-size:13px}
  .datagrid-content {font-size:12px}
  .datagrid-content strong {font-size:22px;margin-right:2px}
  .table-wrap {margin-inline:-8px}
  .table th,.table td {font-size:12px;padding:12px 4px}
  .section-head {gap:8px;margin-bottom:16px}
  .source-chip {font-size:12px}
  input:not([type=radio]),select,textarea {font-size:16px}
  .pick-form {grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:10px}
  .pick-form select {padding-inline:9px 24px;background-position:right 6px center}
  .pick-form button {grid-column:1/-1}
  .actions button {padding-inline:10px}
  .coach {padding:14px}
  .memory-list .empty {padding:16px 10px}
}
@media(max-width:359px){
  .pick-form {grid-template-columns:minmax(0,1fr)}
  #move-question button {font-size:13px;padding-inline:8px}
}
#review {margin-bottom:var(--gap)}
#review-list:empty,#draft-status:empty {display:none}
.review-row,.draft-row {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.draft-row {padding:12px 14px;font-size:14px;border-radius:12px;background:var(--tint);margin-bottom:10px}
.draft-row span {flex:1 1 145px}
#draft-list {margin-bottom:18px}
#study-stats {display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
#study-stats:empty {display:none}
#study-stats span {border-radius:9px;padding:8px 12px;background:var(--tint);font-size:14px;color:var(--deep)}
#conversation summary {cursor:pointer;color:var(--deep);font-size:14px}
#conversation details p {margin-top:12px}
#more-errors {margin-top:12px}
#attempt-title {scroll-margin-top:22px}
.diagnosis {padding:16px 0;border-bottom:1px solid var(--line)}
.diagnosis strong {font-size:15px}
.coach-toggle {position:fixed;right:24px;bottom:24px;display:flex;gap:8px;align-items:center;box-shadow:0 5px 20px #202b7030;border-radius:28px;z-index:3;min-height:48px}
body[data-role=learner] main {padding-bottom:100px}
.coach {position:fixed;right:20px;bottom:84px;width:min(390px,95vw);background:#fff;max-height:calc(100dvh - 105px);overflow:auto;padding:22px;z-index:4;box-shadow:0 12px 52px #1b254427;border:1px solid var(--line);border-radius:20px}
.coach .section-head {position:sticky;top:-22px;background:white;padding:12px 0;z-index:2;margin:-12px 0 10px}
#coach-guide,#coach-mode {font-size:13px}
#coach-mode {color:var(--deep)}
#coach-choices button {font-size:13px;padding:7px 10px;min-height:38px}
#model-opt {display:flex;align-items:center;margin-top:12px}
#model-opt input {width:16px;min-height:16px;margin:0}
.coach-form {grid-template-columns:1fr;gap:8px}
.coach-form button {color:white;background:var(--accent);border:none}
.coach-form button:hover:enabled {background:var(--deep)}
.reply {background:var(--canvas)}
.reply small {display:block;margin-top:8px}
@media(min-width:1250px){
  body:has(.coach:not([hidden])) .shell {padding-right:390px}
  body:has(.coach:not([hidden])) .desk {grid-template-columns:minmax(0,1fr)}
  body:has(.coach:not([hidden])) .course {padding:14px;column-gap:8px}
  body:has(.coach:not([hidden])) .course strong {font-size:16px}
}
@media(max-width:680px){
  .coach-toggle {right:14px;bottom:14px;padding:10px 15px;font-size:13px;min-height:44px}
  .coach {bottom:0;left:0;width:100%;max-height:66dvh;border-radius:20px 20px 0 0;padding-bottom:max(22px,env(safe-area-inset-bottom))}
  #review .section-head {flex-wrap:wrap}
  .review-row>div {flex:1}
  .review-row strong {font-size:15px}
  .draft-row {gap:5px;padding:10px}
  body:has(.coach:not([hidden])) .coach-toggle {visibility:hidden}
}
`;
