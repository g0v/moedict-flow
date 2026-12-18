const unspoken = /^(?:\p{P}|\s|─)$/u
const syllable = /^(˙)?([\u3105-\u312f]{1,3})([ˊˇˋ˙])?$/u

export function alignZhuyin(title: string, reading: string) {
  const letters = Array.from(title)
  const primary =
    reading
      .replace(/<br\s*\/?>.*/isu, '')
      .replace(/<[^>]*>|^（[語讀又]音）|\u200b/gu, '')
      .split(/\/|（又音）|\(變\)/u)[0] ?? ''
  const tokens = primary
    .replace(/([ˊˇˋ])(?=[\u3105-\u312f˙])/gu, '$1 ')
    .split(/[\s\p{P}─]+/u)
    .filter(Boolean)
    .map((token) => syllable.exec(token))
  const aligned =
    tokens.length === letters.filter((letter) => !unspoken.test(letter)).length &&
    tokens.every((match) => match && !(match[1] && match[3]))
  let next = 0
  return letters.map((letter) => {
    const match = aligned && !unspoken.test(letter) ? tokens[next++] : undefined
    return { letter, symbols: match?.[2] ?? '', tone: match?.[1] ?? match?.[3] ?? '' }
  })
}
