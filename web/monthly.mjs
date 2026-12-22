import {parse} from './model.mjs';

const dollars=v=>Math.round(parse(v,'dollars')*100);
const factor=v=>BigInt(Math.round(parse(v,'rate')*10000));
const round=(n,unit)=>Number((n+unit/2n)/unit);
export function yearByMonth(months,terms,accept){
  if(months.length!==12)throw Error('Enter all twelve calendar months.');
  const ceiling=dollars(terms.cap);
  const bonus=factor(terms.boost),base=factor(terms.floor),cash=factor(terms.flat);
  const value=BigInt(Math.round(parse(terms.worth,'pointValue')*10000));
  const rows=months.map(([eligible,maybe,ordinary])=>{
    const fixed=dollars(eligible),uncertain=dollars(maybe),other=dollars(ordinary);
    const total=fixed+uncertain+other,qualified=fixed+(accept?uncertain:0);
    const boosted=Math.min(qualified,ceiling),overflow=qualified-boosted;
    return {total,boosted,overflow,normal:total-boosted};
  });
  const sum=key=>rows.reduce((a,r)=>a+r[key],0);
  const total=sum('total'),boosted=sum('boosted'),normal=sum('normal');
  const earned=BigInt(boosted)*bonus+BigInt(normal)*base;
  const net=round(earned*value,10000000000n)-dollars(terms.fee);
  const alternative=round(BigInt(total)*cash,1000000n)-dollars(terms.otherFee);
  return {rows,total,boosted,normal,overflow:sum('overflow'),points:round(earned,10000n)/100,net,alternative,delta:net-alternative};
}
