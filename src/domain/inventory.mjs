const subjects=['insurance-business','insurance-contract','loss-adjustment-theory'];
const levels=['low','medium','high'];
const allowed=new Set(['id','subject','round','difficulty','contentSha256','reviewStatus','rightsStatus','approvalStatus']);
// This checks metadata shape and declared gates, NOT the truth of approvals or legal correctness.
export function inspectMockInventory(items){
  if(!Array.isArray(items))return {valid:false,issues:['NOT_ARRAY'],total:0};
  const ids=new Set(),hashes=new Set(),counts=new Map(),issues=new Set();let declaredReady=0;
  for(const item of items){
    if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(k=>!allowed.has(k))||
      typeof item.id!=='string'||!item.id.length||!subjects.includes(item.subject)||!Number.isInteger(item.round)||item.round<1||item.round>3||levels[item.round-1]!==item.difficulty||
      !/^[a-f0-9]{64}$/.test(item.contentSha256||'')||!['pending','verified'].includes(item.reviewStatus)||!['pending','confirmed'].includes(item.rightsStatus)||!['pending','approved'].includes(item.approvalStatus)){issues.add('INVALID_METADATA');continue;}
    if(ids.has(item.id))issues.add('DUPLICATE_ID');if(hashes.has(item.contentSha256))issues.add('DUPLICATE_CONTENT_HASH');ids.add(item.id);hashes.add(item.contentSha256);
    const key=item.round+':'+item.subject;counts.set(key,(counts.get(key)||0)+1);
    if(item.reviewStatus==='verified'&&item.rightsStatus==='confirmed'&&item.approvalStatus==='approved')declaredReady++;
  }
  const groups=[];for(let round=1;round<=3;round++)for(const subject of subjects){const count=counts.get(round+':'+subject)||0;groups.push({round,subject,count,expected:40});if(count!==40)issues.add('GROUP_COUNT_MISMATCH');}
  if(items.length!==360)issues.add('TOTAL_COUNT_MISMATCH');if(declaredReady!==360)issues.add('DECLARED_REVIEW_OR_RIGHTS_PENDING');
  return {valid:issues.size===0,issues:[...issues],total:items.length,groups,declaredReady,sourceVerified:false,imported:false};
}
