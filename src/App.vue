<template>
  <div class="game-app" :class="scene?.lightingClass">
    <div v-if="s.screen === 'menu'" class="screen menu-screen">
      <div class="menu-bg">
        <div class="menu-stars"></div>
        <div class="menu-crosshair-bg"></div>
      </div>
      <div class="menu-content">
        <div class="menu-header">
          <div class="menu-icon">🎯</div>
          <h1 class="menu-title">射击移动靶</h1>
          <p class="menu-subtitle">SHOOTING RANGE</p>
        </div>

        <div class="menu-section">
          <h3 class="section-title">选择模式</h3>
          <div class="mode-cards">
            <div
              v-for="m in gameModes"
              :key="m.id"
              class="mode-card"
              :class="{ active: s.selectedMode === m.id }"
              @click="selectMode(m.id)"
            >
              <div class="mode-icon">{{ m.icon }}</div>
              <div class="mode-name">{{ m.name }}</div>
              <div class="mode-desc">{{ m.description }}</div>
            </div>
          </div>
        </div>

        <div class="menu-section">
          <h3 class="section-title">选择武器 <span class="key-hint">(1-4)</span></h3>
          <div class="weapon-cards">
            <div
              v-for="w in weapons"
              :key="w.id"
              class="weapon-card"
              :class="{ active: s.selectedWeapon === w.id }"
              @click="selectWeapon(w.id)"
            >
              <div class="weapon-icon">{{ w.icon }}</div>
              <div class="weapon-name">{{ w.name }}</div>
              <div class="weapon-stats-grid">
                <div class="ws-item"><span class="ws-label">精准</span><div class="ws-bar"><div class="ws-fill" :style="{ width: w.accuracy * 100 + '%' }"></div></div></div>
                <div class="ws-item"><span class="ws-label">射速</span><div class="ws-bar"><div class="ws-fill fire-rate" :style="{ width: Math.min(100, (500 / w.fireRate) * 100) + '%' }"></div></div></div>
                <div class="ws-item"><span class="ws-label">弹夹</span><div class="ws-bar"><div class="ws-fill ammo-fill" :style="{ width: (w.magazineSize / 30) * 100 + '%' }"></div></div></div>
                <div class="ws-item"><span class="ws-label">威力</span><div class="ws-bar"><div class="ws-fill damage-fill" :style="{ width: w.damage * 50 + '%' }"></div></div></div>
              </div>
              <div class="weapon-desc">{{ w.description }}</div>
            </div>
          </div>
        </div>

        <div class="menu-section">
          <h3 class="section-title">选择靶场</h3>
          <div class="scene-cards">
            <div
              v-for="sc in scenes"
              :key="sc.id"
              class="scene-card"
              :class="{ active: s.selectedScene === sc.id }"
              @click="selectScene(sc.id)"
            >
              <div class="scene-icon">{{ sc.icon }}</div>
              <div class="scene-name">{{ sc.name }}</div>
              <div class="scene-desc">{{ sc.description }}</div>
              <div class="scene-preview" :style="{ background: sc.bgGradient }"></div>
            </div>
          </div>
        </div>

        <div class="menu-section" v-if="s.selectedMode === 'training'">
          <h3 class="section-title">移动模式</h3>
          <div class="pattern-cards">
            <div
              v-for="p in patterns"
              :key="p.id"
              class="pattern-card"
              :class="{ active: s.selectedPattern === p.id }"
              @click="selectPattern(p.id)"
            >
              <div class="pattern-icon" :style="{ color: p.color }">{{ p.icon }}</div>
              <div class="pattern-name">{{ p.name }}</div>
              <div class="pattern-desc">{{ p.description }}</div>
            </div>
          </div>
        </div>

        <button class="btn-start-game" @click="startGame">
          <span class="btn-icon">▶</span> 开始射击
        </button>
      </div>
    </div>

    <div
      v-else-if="s.screen === 'playing'"
      class="screen play-screen"
      ref="gameContainer"
      @mousemove="onMouseMove($event, $refs.gameContainer)"
      @mousedown="onMouseDown($event, $refs.gameContainer)"
      @mouseup="onMouseUp"
      @contextmenu.prevent
    >
      <div class="game-bg" :style="bgStyle">
        <div class="sky" :style="skyStyle"></div>
        <div class="ground" :style="groundStyle"></div>
        <div class="scene-overlay" :style="{ opacity: scene?.overlayOpacity || 0 }"></div>
      </div>

      <div class="wind-indicator" v-if="scene?.windEffect > 0">
        <span class="wind-label">风力</span>
        <span class="wind-arrow" :style="{ transform: 'scaleX(' + (s.windOffset > 0 ? 1 : -1) + ')' }">→</span>
        <span class="wind-value">{{ Math.abs(s.windOffset).toFixed(1) }}</span>
      </div>

      <div class="track-container">
        <div v-for="(t, idx) in s.targets" :key="t.id" class="target-track" :style="{ top: t.trackY + 'px' }">
          <div class="track-line"></div>
          <div class="track-line-shadow"></div>
        </div>

        <div
          v-for="(t, idx) in s.targets"
          :key="'tw-' + t.id"
          class="target-wrapper"
          :style="{
            left: t.x + 'px',
            top: t.y + 'px',
            transform: 'translate(-50%, -50%)',
            opacity: t.opacity
          }"
        >
          <div class="target" :class="{ hit: t.isHit, 'hit-flash': t.hitFlash > 0 }" :style="targetSizeStyle(t)">
            <div class="ring ring-5"></div>
            <div class="ring ring-6"></div>
            <div class="ring ring-7"></div>
            <div class="ring ring-8"></div>
            <div class="ring ring-9"></div>
            <div class="ring ring-10"></div>
            <div class="bullseye"></div>
            <div class="target-pattern-badge" :style="{ background: patternColor(t.pattern) }">
              {{ patternIcon(t.pattern) }}
            </div>
          </div>
          <div class="target-stand"></div>
          <div v-if="s.showTrajectory" class="trajectory-arc" :style="trajectoryStyle(t, idx)"></div>
        </div>
      </div>

      <div
        class="crosshair-wrapper"
        :style="{
          left: s.crosshairX + 'px',
          top: s.crosshairY + 'px',
          transform: 'translate(-50%, -50%)'
        }"
      >
        <div class="crosshair" :class="{ shooting: s.isShooting, [s.selectedWeapon]: true }">
          <div class="crosshair-h"></div>
          <div class="crosshair-v"></div>
          <div class="crosshair-circle" :style="crosshairCircleStyle"></div>
          <div class="crosshair-dot"></div>
        </div>
        <div v-if="s.selectedMode !== 'competition'" class="lead-indicator" :style="leadStyle">
          <div class="lead-arrow"></div>
          <span class="lead-text">提前量</span>
        </div>
      </div>

      <div class="gun-container" :style="{ left: gunX + 'px', top: gunY + 'px' }">
        <div class="gun" :class="s.selectedWeapon" :style="{ transform: 'rotate(' + gunAngle + 'deg)' }">
          <div class="gun-body"></div>
          <div class="gun-barrel"></div>
          <div class="gun-sight"></div>
          <div class="gun-handle"></div>
          <div class="gun-stock" v-if="s.selectedWeapon === 'rifle' || s.selectedWeapon === 'sniper'"></div>
          <div class="gun-pump" v-if="s.selectedWeapon === 'shotgun'"></div>
          <div class="muzzle-flash" :class="{ active: s.showMuzzleFlash }"></div>
        </div>
      </div>

      <div class="breath-bar" v-if="s.gameActive">
        <div class="breath-label">屏息 [Shift]</div>
        <div class="breath-track">
          <div class="breath-fill" :style="{ width: s.breathSteadiness * 100 + '%', background: breathBarColor }"></div>
          <div class="breath-fatigue" :style="{ width: s.fatigueLevel * 100 + '%' }"></div>
        </div>
      </div>

      <div class="hud">
        <div class="hud-top">
          <div class="hud-score">
            <span class="hud-label">得分</span>
            <span class="hud-val score-val">{{ s.score }}</span>
          </div>
          <div class="hud-stats">
            <span>命中 <b>{{ s.hits }}</b></span>
            <span>射击 <b>{{ s.shots }}</b></span>
            <span>命中率 <b>{{ accuracy }}%</b></span>
            <span>关卡 <b class="level-val">{{ s.level }}</b></span>
          </div>
          <div class="hud-weapon">
            <span class="weapon-badge">{{ weapon?.icon }} {{ weapon?.name }}</span>
          </div>
        </div>
        <div class="hud-bottom">
          <div class="ammo-display">
            <div class="ammo-count">{{ s.ammo }}</div>
            <div class="ammo-max">/ {{ maxAmmo }}</div>
            <div class="ammo-bar"><div class="ammo-fill" :style="{ width: (s.ammo / maxAmmo * 100) + '%' }"></div></div>
          </div>
          <div class="match-timer" v-if="s.selectedMode === 'competition' && s.matchStarted">
            <div class="timer-val" :class="{ urgent: s.matchTimer <= 10 }">{{ Math.ceil(s.matchTimer) }}</div>
            <div class="timer-label">剩余时间</div>
          </div>
        </div>
      </div>

      <div class="ai-panel" v-if="s.selectedMode === 'competition' && s.aiPlayers.length > 0">
        <div class="ai-title">对手</div>
        <div v-for="ai in s.aiPlayers" :key="ai.name" class="ai-row">
          <div class="ai-dot" :style="{ background: ai.color }"></div>
          <span class="ai-name">{{ ai.name }}</span>
          <span class="ai-score">{{ ai.score }}</span>
          <span class="ai-acc">{{ ai.shots > 0 ? Math.round(ai.hits / ai.shots * 100) : 0 }}%</span>
        </div>
      </div>

      <div class="bullet-holes">
        <div
          v-for="hole in s.bulletHoles"
          :key="hole.id"
          class="bullet-hole"
          :style="{ left: hole.x + 'px', top: hole.y + 'px', transform: 'translate(-50%,-50%)' }"
        >
          <div class="hole-mark" :class="'ring-' + hole.ring"></div>
        </div>
      </div>

      <div
        v-for="popup in s.hitPopups"
        :key="popup.id"
        class="hit-popup"
        :style="{ left: popup.x + 'px', top: popup.y + 'px' }"
      >
        <span class="popup-text" :class="popup.cls">{{ popup.text }}</span>
      </div>

      <div class="reload-overlay" v-if="s.isReloading">
        <div class="reload-box">
          <div class="reload-text">换弹中...</div>
          <div class="reload-progress"><div class="reload-bar" :style="{ width: s.reloadProgress + '%' }"></div></div>
        </div>
      </div>

      <div class="matchmaking-overlay" v-if="s.matchmaking">
        <div class="mm-box">
          <div class="mm-spinner"></div>
          <div class="mm-text">正在匹配对手...</div>
        </div>
      </div>

      <div class="countdown-overlay" v-if="s.matchCountdownActive">
        <div class="countdown-num">{{ s.matchCountdown }}</div>
      </div>

      <div class="game-controls">
        <button class="btn ctrl-btn" @click.stop="togglePause">{{ s.isPaused ? '继续' : '暂停' }}</button>
        <button class="btn ctrl-btn" @click.stop="startReload" :disabled="s.isReloading || s.ammo === maxAmmo">换弹 R</button>
        <button class="btn ctrl-btn btn-exit" @click.stop="goToMenu">退出</button>
      </div>

      <div class="tips" v-if="s.selectedMode === 'training'">
        <div class="tip-item">📐 轨迹预测已开启</div>
        <div class="tip-item">🎯 按提前量指示器瞄准靶子前方</div>
        <div class="tip-item">🫁 按住 Shift 屏息稳定瞄准</div>
        <div class="tip-item">🔄 R 键换弹</div>
      </div>

      <div class="level-up-notice" v-if="s.showLevelUp">
        <div class="level-up-content">
          <div class="level-up-title">关卡提升!</div>
          <div class="level-up-desc">靶子速度加快 - 第 {{ s.level }} 关</div>
        </div>
      </div>

      <div class="pause-overlay" v-if="s.isPaused">
        <div class="pause-box">
          <div class="pause-title">已暂停</div>
          <div class="pause-hint">按 ESC 或点击继续</div>
          <button class="btn ctrl-btn" @click.stop="togglePause">继续</button>
        </div>
      </div>
    </div>

    <div v-else-if="s.screen === 'results'" class="screen results-screen">
      <div class="results-bg"></div>
      <div class="results-content">
        <h2 class="results-title">🏆 比赛结束</h2>
        <div class="results-rank" v-if="s.matchResults">
          <div class="rank-badge" :class="'rank-' + s.matchResults.playerRank">
            #{{ s.matchResults.playerRank }}
          </div>
          <div class="rank-label">你的排名</div>
        </div>
        <div class="results-table" v-if="s.matchResults">
          <div class="rt-header">
            <span>排名</span><span>选手</span><span>得分</span><span>命中率</span>
          </div>
          <div
            v-for="r in s.matchResults.results"
            :key="r.name"
            class="rt-row"
            :class="{ 'is-player': r.isPlayer }"
          >
            <span class="rt-rank">{{ r.rank }}</span>
            <span class="rt-name">
              <span class="rt-dot" :style="{ background: r.color }"></span>
              {{ r.name }}
            </span>
            <span class="rt-score">{{ r.score }}</span>
            <span class="rt-acc">{{ r.accuracy }}%</span>
          </div>
        </div>
        <div class="results-actions">
          <button class="btn btn-replay" @click="startGame">再来一局</button>
          <button class="btn btn-menu" @click="goToMenu">返回菜单</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useGameStore } from './game/store.js'
import { WEAPONS, SCENES, MOVEMENT_PATTERNS, GAME_MODES } from './game/config.js'

const {
  state: s, weapon, scene, mode, pattern,
  accuracy, maxAmmo, gunX, gunY, gunAngle,
  totalSwayX, totalSwayY, leadOffsets,
  startGame, togglePause, startReload,
  onMouseMove, onMouseDown, onMouseUp,
  updateContainerSize, goToMenu,
  selectWeapon, selectScene, selectMode, selectPattern,
  startGameLoop, stopGameLoop,
  handleKeydown, handleKeyup
} = useGameStore()

const weapons = Object.values(WEAPONS)
const scenes = Object.values(SCENES)
const patterns = Object.values(MOVEMENT_PATTERNS)
const gameModes = Object.values(GAME_MODES)

const bgStyle = computed(() => ({
  background: scene.value?.bgGradient || ''
}))
const skyStyle = computed(() => ({
  background: scene.value?.skyGradient || ''
}))
const groundStyle = computed(() => ({
  background: scene.value?.groundGradient || ''
}))

const crosshairCircleStyle = computed(() => {
  const breathScale = 1 + (1 - s.breathSteadiness) * 0.8
  return { transform: 'translate(-50%,-50%) scale(' + breathScale + ')' }
})

const breathBarColor = computed(() => {
  if (s.fatigueLevel > 0.5) return '#ff4757'
  if (s.breathSteadiness > 0.5) return '#2ed573'
  return '#4ecdc4'
})

const leadStyle = computed(() => {
  if (!s.targets.length) return { display: 'none' }
  const t = s.targets[0]
  const offset = leadOffsets.value[0] || 0
  const dist = Math.abs(s.crosshairX - t.x)
  if (dist > 500) return { display: 'none' }
  return { transform: `translate(${offset}px, -100px)` }
})

function targetSizeStyle(t) {
  const scale = t.radius / 70
  return { transform: `translate(-50%,-50%) scale(${scale})` }
}

function patternColor(p) {
  return MOVEMENT_PATTERNS[p]?.color || '#4ecdc4'
}

function patternIcon(p) {
  return MOVEMENT_PATTERNS[p]?.icon || '↔'
}

function trajectoryStyle(t, idx) {
  const offset = leadOffsets.value[idx] || 0
  return {
    width: Math.abs(offset) + 'px',
    left: offset > 0 ? '50%' : (50 + offset / t.radius * 50) + '%',
    background: `linear-gradient(90deg, transparent, ${patternColor(t.pattern)}60)`
  }
}

import { onMounted, onUnmounted } from 'vue'

onMounted(() => {
  const el = document.querySelector('.play-screen')
  if (el) updateContainerSize(el)
  window.addEventListener('resize', () => {
    const el = document.querySelector('.play-screen')
    if (el) updateContainerSize(el)
  })
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('keyup', handleKeyup)
  startGameLoop()
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('keyup', handleKeyup)
  stopGameLoop()
})
</script>
