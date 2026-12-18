import { expect, it } from 'vitest'
import { alignZhuyin } from '../zhuyin'

it('將本音按字對齊，保留標點且接受前後兩種輕聲記法', () => {
  expect(alignZhuyin('𠮷、好嗎', '（讀音）ㄐㄧˊ、ㄏㄠˇ ㄇㄚ˙ / ㄏㄠˋ')).toEqual([
    { letter: '𠮷', symbols: 'ㄐㄧ', tone: 'ˊ' },
    { letter: '、', symbols: '', tone: '' },
    { letter: '好', symbols: 'ㄏㄠ', tone: 'ˇ' },
    { letter: '嗎', symbols: 'ㄇㄚ', tone: '˙' },
  ])
  expect(alignZhuyin('子', '˙ㄗ')).toEqual([{ letter: '子', symbols: 'ㄗ', tone: '˙' }])
})

it('音節數不明時仍完整顯示詞目，不把注音錯標在其他字上', () => {
  expect(alignZhuyin('花兒', 'ㄏㄨㄚ')).toEqual([
    { letter: '花', symbols: '', tone: '' },
    { letter: '兒', symbols: '', tone: '' },
  ])
})
