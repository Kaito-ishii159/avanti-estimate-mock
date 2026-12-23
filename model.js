'use strict';
// Measurements are stored in integer mm. Round only once per line, before tax.
const Estimate = (() => {
  const today = (offset = 0) => new Date(Date.now() + (9 + 24 * offset) * 3600000).toISOString().slice(0,10);
  const id = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  const item = (p, place = '', w = '', h = '', count = 1) => ({
    place, w, h, count, product: p?.id || '', material: p?.name || '', rate: p?.price ?? ''
  });
  const blank = () => ({
    id: id(), created: today(), scheduled: '', title: '', type: '', address: '', tel: '', email: '',
    rows: [item()], fees: [], note: ''
  });
  const amount = r => {
    const mm2 = Number(r.w) * Number(r.h) * Number(r.count);
    return {mm2, area: mm2 / 1e6, cost: Number((BigInt(mm2) * BigInt(r.rate) + 500000n) / 1000000n)};
  };
  function sum(q) {
    let mm2 = 0, count = 0, work = 0;
    for (const r of q.rows) {
      const a = amount(r);
      mm2 += a.mm2; work += a.cost;
      if (a.mm2) count += Number(r.count);
    }
    const extra = q.fees.reduce((s, f) => s + Number(f.price), 0);
    const sub = work + extra, tax = Math.floor(sub / 10);
    return {area:mm2 / 1e6, count, work, extra, sub, tax, total:sub + tax};
  }
  const createList = items => items.map(([name,price]) => ({name, price, id:id()}));
  function initial() {
    const products = createList([
      ['遮熱フィルム',8500],['飛散防止フィルム',6500],['目隠しフィルム',7200],
      ['防犯フィルム',14800],['UVカットフィルム',5800],['透明断熱フィルム',11000]
    ]);
    const expenses = createList([
      ['基本諸経費',5000],['追加人工費',18000],['夜間工事費',12000],['パーキング費',1500],
      ['高所作業費',10000],['異形施工費',3000],['外貼り施工費',5000],['特殊作業費',8000],
      ['CPマーク申請用',2000],['出荷証明書発行用',1500],['小規模工事費',5000],['送料',1000]
    ]);
    const first = {...blank(), title:'青葉台レジデンス 301号室', type:'マンション', scheduled:today(7),
      rows:[item(products[0],'リビング',900,1800,2), item(products[1],'洋室',800,1200,2),item(products[2],'玄関',600,900,1)],
      fees:[{...expenses[0]},{...expenses[3]}]};
    const past = {...blank(), title:'さくらビル 2階', type:'オフィス', created:today(-3), scheduled:today(3),
      rows:[item(products[4],'会議室',850,1500,4)],fees:[{...expenses[0]}]};
    return {products,expenses,quotes:[past],current:first,dirty:false,role:'現場担当'};
  }
  return {today, id, item, blank, amount, sum, initial};
})();
if (typeof module !== 'undefined') module.exports = Estimate;
