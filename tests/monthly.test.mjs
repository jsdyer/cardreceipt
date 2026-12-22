import {yearByMonth} from '../web/monthly.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const terms={cap:'2500',boost:5,floor:1,worth:1,fee:99,flat:3.75,otherFee:0};
const series=n=>Array.from({length:12},(_,i)=>[i<n?12000/n:0,0,0]);
test('monthly rather than annual cap can reverse the result',()=>{
 const flat=yearByMonth(series(12),terms,true),lumpy=yearByMonth(series(4),terms,true);
 assert.equal(flat.points,60000);assert.equal(lumpy.points,52000);assert.equal(flat.delta,5100);assert.equal(lumpy.delta,-2900);
 assert.equal(lumpy.overflow,200000);
});
test('unknown merchant can change only the remaining eligible portion',()=>{
 const a=series(6);a[0]=[2000,1100,20];
 const yes=yearByMonth(a,terms,true),no=yearByMonth(a,terms,false);
 assert.equal(yes.total,no.total);assert.equal(yes.points-no.points,2000);
 assert.equal(yes.overflow,60000);assert.equal(no.overflow,0);
 assert.throws(()=>yearByMonth(a.slice(0,10),terms,false));
 assert.throws(()=>yearByMonth(a,{...terms,cap:-5},false));
});
