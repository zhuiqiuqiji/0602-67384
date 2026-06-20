export function createMatch(playerScore, playerHits, playerShots, aiPlayers) {
  const results = [
    {
      name: '你',
      score: playerScore,
      hits: playerHits,
      shots: playerShots,
      accuracy: playerShots > 0 ? Math.round((playerHits / playerShots) * 100) : 0,
      isPlayer: true,
      color: '#4ecdc4'
    },
    ...aiPlayers.map(ai => ({
      name: ai.name,
      score: ai.score,
      hits: ai.hits,
      shots: ai.shots,
      accuracy: ai.shots > 0 ? Math.round((ai.hits / ai.shots) * 100) : 0,
      isPlayer: false,
      color: ai.color
    }))
  ]

  results.sort((a, b) => b.score - a.score)

  results.forEach((r, i) => {
    r.rank = i + 1
  })

  return {
    results,
    playerRank: results.findIndex(r => r.isPlayer) + 1,
    totalPlayers: results.length
  }
}

export function updateMatch(matchState, playerScore) {
  if (matchState) {
    const playerResult = matchState.results.find(r => r.isPlayer)
    if (playerResult) {
      playerResult.score = playerScore
    }
    matchState.results.sort((a, b) => b.score - a.score)
    matchState.results.forEach((r, i) => { r.rank = i + 1 })
    matchState.playerRank = matchState.results.findIndex(r => r.isPlayer) + 1
  }
}

export function endMatch(matchState) {
  return matchState
}
