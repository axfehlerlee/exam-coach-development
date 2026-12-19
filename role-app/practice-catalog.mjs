import { gradeQuestions } from '../app/portal/domain/practice.ts';
import bank from '../app/data/public-practice-questions.json' with { type: 'json' };

const labels = ['①','②','③','④'];
const source = bank.metadata.title+' · '+bank.metadata.version;

export function makeCatalog(items, title=source) {
  const packs = new Map();
  for (const q of items) {
    const key=q.setNo+'/'+q.subjectCode;
    if (!packs.has(key)) packs.set(key,[]);
    packs.get(key).push(q);
  }
  const select=(setNo,subject)=>packs.get(setNo+'/'+subject) || [];
  return {
    source:title,
    groups() {
      return [...packs.values()].map(rows=>({setNo:rows[0].setNo,subject:rows[0].subjectCode,count:rows.length}))
        .sort((a,b)=>a.setNo-b.setNo || a.subject.localeCompare(b.subject));
    },
    questions(setNo,subject) {
      return select(setNo,subject).map(q=>({
        id:q.id,prompt:q.prompt,choices:labels.map(label=>q.choices[label]),
        context:[...(q.context ? [[q.context.label,q.context.text].filter(Boolean).join(' · ')] : []),...q.statements],
        dataTable:q.dataTable,keywords:q.keywords,
      }));
    },
    grade(setNo,subject,answers) {
      const selected=Object.fromEntries(Object.entries(answers).map(([id,value])=>[id,labels[value-1]]));
      const rows=select(setNo,subject);
      const graded=gradeQuestions(rows,selected);
      if (!graded) return null;
      return {...graded,results:graded.results.map((result,i)=>({
        ...result,selected:labels.indexOf(result.selected)+1,
        acceptedAnswers:result.acceptedAnswers.map(a=>labels.indexOf(a)+1),
        ...(rows[i].explanation ? {explanation:rows[i].explanation,reference:rows[i].reference} : {}),
      }))};
    },
  };
}
export const publicCatalog=makeCatalog(bank.questions);

// Seed one immutable revision in a single batch. No schema changes or client-supplied keys.
export async function loadCatalog(db) {
  const query=db.prepare('SELECT items FROM role_question_sets WHERE version=? ORDER BY set_no,subject').bind(source);
  let rows=(await query.all()).results;
  const groups=publicCatalog.groups();
  if (rows.length!==groups.length) {
    const inserts=groups.map(({setNo,subject})=>db.prepare(
      'INSERT INTO role_question_sets(version,subject,set_no,items) VALUES(?,?,?,?) ON CONFLICT DO NOTHING'
    ).bind(source,subject,setNo,JSON.stringify(bank.questions.filter(q=>q.subjectCode===subject && q.setNo===setNo))));
    rows=(await db.batch([...inserts,query])).at(-1).results;
  }
  const catalog=makeCatalog(rows.flatMap(row=>JSON.parse(row.items)));
  if (JSON.stringify(catalog.groups())!==JSON.stringify(groups)) throw new Error('Catalog revision mismatch');
  return catalog;
}
