'use strict';
const pack = [...'A23456789JQK'].flatMap(r => [...'♠♥♦♣'].map(s => r+s));
function shuffle() {
  const cards = Array(6).fill(pack).flat();
  for (let i=cards.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function total(cards) {
  const low = cards.reduce((sum,c) => sum + (c[0]==='A' ? 1 : Number(c[0]) || 10), 0);
  return low<=11 && cards.some(c=>c[0]==='A') ? low+10 : low;
}

// Net units per original stake. A split 21 is eligible for bonuses but isn't natural.
function payoff({cards, split, doubled, folded}, dealer) {
  if (folded) return doubled ? -1 : -0.5;
  const n = total(cards), d = total(dealer), stake = doubled ? 2 : 1;
  if (n===21) {
    if (doubled) return 2;
    if (!split && cards.length===2) return 1.5;
    const ranks = cards.map(c=>c[0]).sort().join('');
    if (ranks==='678' || ranks==='777') {
      if (!cards.every(c=>c[1]===cards[0][1])) return 1.5;
      return cards[0][1]==='♠' ? 3 : 2;
    }
    return cards.length>=7 ? 3 : cards.length===6 ? 2 : cards.length===5 ? 1.5 : 1;
  }
  if (n>21) return -stake;
  return stake * (d>21 ? 1 : Math.sign(n-d));
}

function moves(h) {
  if (h.folded || total(h.cards)>=21) return [];
  if (h.doubled) return ['Stand','Rescue'];
  const options = ['Hit','Stand','Double'];
  if (!h.split && h.cards.length===2) {
    if (h.cards[0][0]===h.cards[1][0]) options.push('Split');
    options.push('Surrender');
  }
  return options;
}

// Infinite shoe approximation. Condition on the dealer having peeked without blackjack.
function advice(hand, up) {
  const outcomes = new Map(), memo = new Map();
  const holes = pack.filter(c=>total([up,c])!==21);
  const ranks = pack.filter(c=>c[1]==='♠');
  function dealer(cards, p) {
    const n = total(cards);
    if (n>=17) {
      const prior = outcomes.get(n);
      outcomes.set(n, {cards, p:p+(prior?.p || 0)});
    } else for (const c of ranks) dealer([...cards,c],p/ranks.length);
  }
  for (const c of holes) dealer([up,c],1/holes.length);
  function stand(h) {
    let value=0;
    for (const o of outcomes.values()) value+=o.p*payoff(h,o.cards);
    return value;
  }
  function best(h) {
    const n=total(h.cards);
    if (n>=21) return payoff(h,[]);
    // After two cards, suit and rank patterns no longer affect future bonuses.
    const key=h.cards.length<=2 ? h.cards.join('')+h.split :
      [n,total([...h.cards,'K♠']),h.cards.length].join('/');
    if (!memo.has(key)) memo.set(key,Math.max(...Object.values(scores(h))));
    return memo.get(key);
  }
  function scores(h) {
    const options=moves(h), values={Stand:stand(h)};
    if (h.doubled) return {...values, Rescue:-1};
    const pool=h.cards.length===2 ? pack : ranks;
    const mean=fn=>pool.reduce((s,c)=>s+fn(c),0)/pool.length;
    values.Hit=mean(c=>best({...h,cards:[...h.cards,c]}));
    values.Double=mean(c=>{
      const next={...h,cards:[...h.cards,c],doubled:true};
      return total(next.cards)>21 ? -2 : Math.max(-1,stand(next));
    });
    if (options.includes('Surrender')) values.Surrender=-0.5;
    if (options.includes('Split')) values.Split=h.cards.reduce((s,x)=>
      s+mean(c=>best({cards:[x,c],split:true})),0);
    return values;
  }
  return Object.entries(scores(hand)).sort((a,b)=>b[1]-a[1]);
}

if (typeof module!=='undefined') module.exports={shuffle,total,payoff,moves,advice};
