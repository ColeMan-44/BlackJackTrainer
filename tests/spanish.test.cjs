const test=require('node:test');
const assert=require('node:assert/strict');
const {shuffle,total,payoff,moves,advice}=require('../spanish');
test('six Spanish decks and soft aces',()=>{
  const shoe=shuffle();
  assert.equal(shoe.length,288);
  assert.equal(new Set(shoe).size,48);
  assert.ok(shoe.every(c=>!c.startsWith('10')));
  assert.equal(total(['A♠','A♥','Q♦']),12);
});
test('player 21 beats dealer 21 with applicable bonuses',()=>{
  for(const [cards,expected] of [
    ['A♠ K♦',1.5],['6♠ 7♥ 8♦',1.5],['7♥ 7♥ 7♥',2],['8♠ 6♠ 7♠',3],
    ['2♠ 3♦ 4♣ 5♦ 7♥',1.5],['2♠ 3♦ 4♣ 5♦ 5♥ 2♦',2],['3♠ '.repeat(7).trim(),3]
  ]) assert.equal(payoff({cards:cards.split(' ')},['A♦','J♣']),expected);
  assert.equal(payoff({cards:['A♠','Q♥'],split:true},['9♦','6♥','6♠']),1);
  assert.equal(payoff({cards:['6♠','7♠','8♠'],doubled:true},['K♦','J♣']),2);
});
test('split, double and rescue limits',()=>{
  const h={cards:['A♠','A♥']};
  assert.equal(advice(h,'6♦')[0][0],'Split');
  h.split=true;
  h.cards.push('3♦');
  assert.deepEqual(moves(h),['Hit','Stand','Double']);
  h.doubled=true;
  assert.deepEqual(moves(h),['Stand','Rescue']);
  assert.equal(payoff({...h,folded:true},['Q♠','9♥']),-1);
});
