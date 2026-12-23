const test = require('node:test');
const assert = require('node:assert/strict');
const { initial, sum, blank, amount, item } = require('../model.js');

test('未入力では NaN や架空の金額を出さない', () => {
  const q = blank();
  assert.equal(sum(q).total, 0);
  assert.equal(sum(q).count, 0);
});
test('初期明細の枚数・平米・諸経費・消費税', () => {
  const q = initial().current;
  assert.deepEqual(sum(q), { count:5, area:5.7, work:43908, extra:6500, sub:50408, tax:5040, total:55448 });
});
test('面積は途中で丸めず、行ごとに円未満四捨五入', () => {
  assert.equal(amount(item({price:1000},'南側',5,100,1)).cost,1);
  assert.equal(amount(item({price:999},'南側',5,100,1)).cost,0);
  assert.equal(amount(item({price:8500},'南側',910,1820,2)).cost,28155);
});
test('15行、12項目を全て合算し、商品改定で既存の単価は変わらない', () => {
  const d=initial(), q=blank();
  q.rows=Array.from({length:15},()=>item(d.products[0],'窓',1000,2000,2));
  q.fees=d.expenses.map(f=>({...f}));
  d.products[0].price=9;
  assert.equal(sum(q).area,60);
  assert.equal(sum(q).work,510000);
  assert.equal(sum(q).extra, d.expenses.reduce((n,f)=>n+f.price,0));
});
