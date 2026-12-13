// Tokens 0..3 are cities, 4..5 labels, 6..7 prices. The boundary is
// start-of-record as input and end-of-record as output. Each row is a
// categorical distribution with nine trainable logits, initialized to zero.
export const boundary = 8
const count = boundary + 1
const matrix = () => Array.from({ length: count }, () => Array(count).fill(0))

export function records(cityFirst, copies) {
  const train = [],
    valid = []
  for (let city = 0; city < 4; city++) {
    const label = city < 2 ? 4 : 5
    const amount = city % 2 === 0 ? 6 : 7
    const sequence = (field) => (cityFirst ? [city, field, amount] : [field, city, amount])
    train.push({ words: sequence(label), copies: copies[city] })
    valid.push({ words: sequence(9 - label), copies: 1 })
  }
  return { train, valid }
}

function counts(records) {
  const table = matrix()
  let total = 0
  for (const { words, copies } of records) {
    const line = [boundary, ...words, boundary]
    for (let i = 1; i < line.length; i++) {
      table[line[i - 1]][line[i]] += copies
      total += copies
    }
  }
  return { table, total }
}

function summarize(weights, train, valid) {
  const probabilities = weights.map((row) => {
    const maximum = Math.max(...row)
    const exp = row.map((x) => Math.exp(x - maximum))
    const sum = exp.reduce((a, b) => a + b)
    return exp.map((x) => x / sum)
  })
  const gradient = matrix()
  let trainLoss = 0,
    validLoss = 0,
    priceLoss = 0
  for (let i = 0; i < count; i++) {
    const uses = train.table[i].reduce((a, b) => a + b)
    for (let j = 0; j < count; j++) {
      const p = probabilities[i][j]
      gradient[i][j] = (uses * p - train.table[i][j]) / train.total
      const loss = -Math.log(p)
      trainLoss += train.table[i][j] * loss
      validLoss += valid.table[i][j] * loss
      if (j === 6 || j === 7) priceLoss += valid.table[i][j] * loss
    }
  }
  return {
    weights,
    probabilities,
    gradient,
    loss: [trainLoss / train.total, validLoss / valid.total, priceLoss / (valid.total / 4)],
  }
}

export function initialize(cityFirst, copies) {
  const data = records(cityFirst, copies)
  const train = counts(data.train),
    valid = counts(data.valid)
  const first = summarize(matrix(), train, valid)
  return { ...first, data, train, valid, history: [first.loss], steps: 0 }
}

// Full-batch gradient descent on mean next-token negative log-likelihood.
export function advance(state, rate, steps = 1) {
  let result = state
  const history = state.history.slice()
  for (let i = 0; i < steps; i++) {
    const weights = result.weights.map((row, a) => row.map((w, b) => w - rate * result.gradient[a][b]))
    result = summarize(weights, state.train, state.valid)
    history.push(result.loss)
  }
  return { ...state, ...result, history, steps: state.steps + steps }
}

// Keep the selected prefix out of the sampled suffix. The boundary stops generation.
export function sample(probabilities, start = boundary, random = Math.random) {
  let current = start
  const tokens = []
  for (let i = 0; i < 8; i++) {
    const value = random()
    let cumulative = 0
    const row = probabilities[current]
    let next = boundary
    for (let j = 0; j < count; j++) {
      cumulative += row[j]
      if (value < cumulative) {
        next = j
        break
      }
    }
    tokens.push({ id: next, probability: row[next] })
    if (next === boundary) break
    current = next
  }
  return tokens
}
