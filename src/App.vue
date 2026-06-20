<template>
  <div class="game-container" ref="gameContainer" @mousemove="onMouseMove" @click="onShoot">
    <div class="sky"></div>
    <div class="ground"></div>

    <div class="range-info">
      <h1 class="game-title">射击移动靶训练</h1>
      <div class="stats">
        <div class="stat-item">
          <span class="stat-label">得分</span>
          <span class="stat-value score">{{ score }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">命中</span>
          <span class="stat-value">{{ hits }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">射击</span>
          <span class="stat-value">{{ shots }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">命中率</span>
          <span class="stat-value">{{ accuracy }}%</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">关卡</span>
          <span class="stat-value level">{{ level }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">剩余弹夹</span>
          <span class="stat-value ammo">{{ ammo }} / {{ maxAmmo }}</span>
        </div>
      </div>
    </div>

    <div class="track-container">
      <div class="track" :style="{ top: trackY + 'px' }">
        <div class="track-line"></div>
        <div class="track-line-shadow"></div>
      </div>

      <div
        class="target-wrapper"
        :style="{
          left: targetX + 'px',
          top: trackY + 'px',
          transform: 'translate(-50%, -50%)'
        }"
      >
        <div class="target" :class="{ hit: isTargetHit, 'hit-flash': showHitFlash }">
          <div class="ring ring-10"></div>
          <div class="ring ring-9"></div>
          <div class="ring ring-8"></div>
          <div class="ring ring-7"></div>
          <div class="ring ring-6"></div>
          <div class="ring ring-5"></div>
          <div class="bullseye"></div>
          <div class="target-label">{{ direction > 0 ? '→' : '←' }}</div>
        </div>
        <div class="target-stand"></div>
      </div>
    </div>

    <div
      class="crosshair-wrapper"
      :style="{
        left: crosshairX + 'px',
        top: crosshairY + 'px',
        transform: 'translate(-50%, -50%)'
      }"
    >
      <div class="crosshair" :class="{ shooting: isShooting }">
        <div class="crosshair-h"></div>
        <div class="crosshair-v"></div>
        <div class="crosshair-circle"></div>
        <div class="crosshair-dot"></div>
        <div class="crosshair-tick top"></div>
        <div class="crosshair-tick bottom"></div>
        <div class="crosshair-tick left"></div>
        <div class="crosshair-tick right"></div>
      </div>
      <div class="lead-indicator" v-if="showLeadIndicator" :style="leadIndicatorStyle">
        <div class="lead-arrow"></div>
        <span class="lead-text">↑ 提前量</span>
      </div>
    </div>

    <div class="gun-container" :style="{ left: gunX + 'px', top: gunY + 'px' }">
      <div class="gun" :style="{ transform: 'rotate(' + gunAngle + 'deg)' }">
        <div class="gun-body"></div>
        <div class="gun-barrel"></div>
        <div class="gun-sight"></div>
        <div class="gun-handle"></div>
        <div class="muzzle-flash" :class="{ active: showMuzzleFlash }"></div>
      </div>
    </div>

    <div class="bullet-holes">
      <div
        v-for="hole in bulletHoles"
        :key="hole.id"
        class="bullet-hole"
        :style="{
          left: hole.x + 'px',
          top: hole.y + 'px',
          transform: 'translate(-50%, -50%)'
        }"
      >
        <div class="hole-mark" :class="'ring-' + hole.ring"></div>
        <div class="hole-score" v-if="hole.ring > 0">+{{ hole.ring }}</div>
      </div>
    </div>

    <div class="hit-popup" v-if="showHitPopup" :style="{ left: popupX + 'px', top: popupY + 'px' }">
      <span class="popup-text" :class="'popup-' + popupRing">{{ popupText }}</span>
    </div>

    <div class="reload-overlay" v-if="isReloading">
      <div class="reload-box">
        <div class="reload-text">换弹中...</div>
        <div class="reload-progress"><div class="reload-bar" :style="{ width: reloadProgress + '%' }"></div></div>
      </div>
    </div>

    <div class="game-controls">
      <button v-if="!gameStarted" class="btn btn-start" @click.stop="startGame">开始训练</button>
      <button v-else-if="isPaused" class="btn btn-resume" @click.stop="togglePause">继续</button>
      <button v-else class="btn btn-pause" @click.stop="togglePause">暂停</button>
      <button class="btn btn-reload" @click.stop="reload" :disabled="isReloading || ammo === maxAmmo">换弹 (R)</button>
      <button class="btn btn-reset" @click.stop="resetGame">重置</button>
    </div>

    <div class="instructions">
      <div class="instruction-item">🎯 鼠标跟随瞄准</div>
      <div class="instruction-item">🔫 点击射击</div>
      <div class="instruction-item">📐 计算提前量：移动靶子需预判其位置</div>
      <div class="instruction-item">🔄 R键换弹</div>
    </div>

    <div class="level-up-notice" v-if="showLevelUp">
      <div class="level-up-content">
        <div class="level-up-title">关卡提升!</div>
        <div class="level-up-desc">靶子速度加快 - 第 {{ level }} 关</div>
      </div>
    </div>
  </div>
</template>

<script setup>import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
const gameContainer = ref(null);
const score = ref(0);
const hits = ref(0);
const shots = ref(0);
const level = ref(1);
const ammo = ref(10);
const maxAmmo = ref(10);
const isReloading = ref(false);
const reloadProgress = ref(0);
const gameStarted = ref(false);
const isPaused = ref(false);
const containerWidth = ref(1200);
const containerHeight = ref(700);
const trackY = ref(280);
const targetX = ref(200);
const targetY = ref(280);
const targetRadius = 80;
const targetSpeed = ref(2.5);
const direction = ref(1);
const isTargetHit = ref(false);
const showHitFlash = ref(false);
const crosshairX = ref(600);
const crosshairY = ref(350);
const isShooting = ref(false);
const showMuzzleFlash = ref(false);
const bulletHoles = reactive([]);
const showHitPopup = ref(false);
const popupX = ref(0);
const popupY = ref(0);
const popupRing = ref(0);
const popupText = ref('');
const showLeadIndicator = ref(true);
const showLevelUp = ref(false);
const hitsForNextLevel = 5;
const bulletSpeed = 1400;
const gunX = computed(() => containerWidth.value / 2);
const gunY = computed(() => containerHeight.value - 100);
const gunAngle = computed(() => {
 const dx = crosshairX.value - gunX.value;
 const dy = crosshairY.value - gunY.value;
 let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
 angle = Math.max(-45, Math.min(45, angle));
 return angle;
});
const accuracy = computed(() => {
 if (shots.value === 0)
 return 0;
 return Math.round((hits.value / shots.value) * 100);
});
const predictedOffset = computed(() => {
 const dx = targetX.value - gunX.value;
 const dy = trackY.value - gunY.value;
 const distance = Math.sqrt(dx * dx + dy * dy);
 const flyTime = distance / bulletSpeed;
 const offset = targetSpeed.value * 60 * flyTime * direction.value;
 return offset;
});
const leadIndicatorStyle = computed(() => {
 const distance = Math.abs(crosshairX.value - targetX.value);
 if (distance > 500)
 return { display: 'none' };
 return {
 transform: `translate(${predictedOffset.value}px, -120px)`
 };
});
let animationId = null;
let lastTime = 0;
let holeIdCounter = 0;
const updateContainerSize = () => {
 if (gameContainer.value) {
 const rect = gameContainer.value.getBoundingClientRect();
 containerWidth.value = rect.width;
 containerHeight.value = rect.height;
 trackY.value = Math.round(containerHeight.value * 0.4);
 }
};
const onMouseMove = (e) => {
 if (!gameStarted.value || isPaused.value)
 return;
 const rect = gameContainer.value.getBoundingClientRect();
 crosshairX.value = e.clientX - rect.left;
 crosshairY.value = e.clientY - rect.top;
};
const onShoot = (e) => {
 if (!gameStarted.value || isPaused.value)
 return;
 if (isReloading.value)
 return;
 if (ammo.value <= 0) {
 reload();
 return;
 }
 shots.value++;
 ammo.value--;
 isShooting.value = true;
 showMuzzleFlash.value = true;
 setTimeout(() => {
 isShooting.value = false;
 showMuzzleFlash.value = false;
 }, 100);
 const rect = gameContainer.value.getBoundingClientRect();
 const shootX = e.clientX - rect.left;
 const shootY = e.clientY - rect.top;
 checkHit(shootX, shootY);
};
const checkHit = (shootX, shootY) => {
 const dx = shootX - gunX.value;
 const dy = shootY - gunY.value;
 const bulletDistance = Math.sqrt(dx * dx + dy * dy);
 const flyTime = bulletDistance / bulletSpeed;
 const predictedTargetX = targetX.value + targetSpeed.value * 60 * flyTime * direction.value;
 const predictedTargetY = trackY.value;
 const hitDx = shootX - predictedTargetX;
 const hitDy = shootY - predictedTargetY;
 const distance = Math.sqrt(hitDx * hitDx + hitDy * hitDy);
 let ring = 0;
 if (distance <= targetRadius * 0.1)
 ring = 10;
 else if (distance <= targetRadius * 0.25)
 ring = 9;
 else if (distance <= targetRadius * 0.4)
 ring = 8;
 else if (distance <= targetRadius * 0.55)
 ring = 7;
 else if (distance <= targetRadius * 0.7)
 ring = 6;
 else if (distance <= targetRadius * 0.85)
 ring = 5;
 else if (distance <= targetRadius)
 ring = 1;
 if (ring > 0) {
 hits.value++;
 score.value += ring;
 isTargetHit.value = true;
 showHitFlash.value = true;
 setTimeout(() => {
 isTargetHit.value = false;
 showHitFlash.value = false;
 }, 200);
 showHitPopup.value = true;
 popupX.value = shootX;
 popupY.value = shootY - 60;
 popupRing.value = ring;
 if (ring === 10)
 popupText.value = '完美! +10';
 else if (ring >= 8)
 popupText.value = `优秀! +${ring}`;
 else if (ring >= 6)
 popupText.value = `良好! +${ring}`;
 else if (ring >= 5)
 popupText.value = `命中! +${ring}`;
 else
 popupText.value = `擦边! +${ring}`;
 setTimeout(() => {
 showHitPopup.value = false;
 }, 800);
 if (hits.value > 0 && hits.value % hitsForNextLevel === 0) {
 levelUp();
 }
 }
 const hole = {
 id: holeIdCounter++,
 x: shootX,
 y: shootY,
 ring: ring
 };
 bulletHoles.push(hole);
 setTimeout(() => {
 const idx = bulletHoles.findIndex(h => h.id === hole.id);
 if (idx > -1)
 bulletHoles.splice(idx, 1);
 }, 4000);
};
const levelUp = () => {
 level.value++;
 targetSpeed.value = Math.min(targetSpeed.value + 0.6, 10);
 showLevelUp.value = true;
 setTimeout(() => {
 showLevelUp.value = false;
 }, 2000);
};
const gameLoop = (time) => {
 if (!lastTime)
 lastTime = time;
 const delta = (time - lastTime) / 16.67;
 lastTime = time;
 if (gameStarted.value && !isPaused.value) {
 targetX.value += targetSpeed.value * direction.value * delta;
 if (targetX.value >= containerWidth.value - targetRadius - 40) {
 targetX.value = containerWidth.value - targetRadius - 40;
 direction.value = -1;
 }
 else if (targetX.value <= targetRadius + 40) {
 targetX.value = targetRadius + 40;
 direction.value = 1;
 }
 targetY.value = trackY.value + Math.sin(time / 500) * 8;
 }
 animationId = requestAnimationFrame(gameLoop);
};
const reload = () => {
 if (isReloading.value || ammo.value === maxAmmo.value)
 return;
 isReloading.value = true;
 reloadProgress.value = 0;
 const startTime = performance.now();
 const reloadDuration = 1500;
 const animateReload = (now) => {
 const elapsed = now - startTime;
 reloadProgress.value = Math.min((elapsed / reloadDuration) * 100, 100);
 if (elapsed < reloadDuration) {
 requestAnimationFrame(animateReload);
 }
 else {
 ammo.value = maxAmmo.value;
 isReloading.value = false;
 reloadProgress.value = 0;
 }
 };
 requestAnimationFrame(animateReload);
};
const startGame = () => {
 gameStarted.value = true;
 isPaused.value = false;
 resetGameState();
};
const togglePause = () => {
 isPaused.value = !isPaused.value;
};
const resetGameState = () => {
 score.value = 0;
 hits.value = 0;
 shots.value = 0;
 level.value = 1;
 ammo.value = maxAmmo.value;
 targetSpeed.value = 2.5;
 targetX.value = 200;
 direction.value = 1;
 lastTime = 0;
 bulletHoles.splice(0, bulletHoles.length);
};
const resetGame = () => {
 gameStarted.value = false;
 isPaused.value = false;
 resetGameState();
};
const handleKeydown = (e) => {
 if (e.key === 'r' || e.key === 'R') {
 reload();
 }
 if (e.key === 'Escape') {
 if (gameStarted.value)
 togglePause();
 }
};
onMounted(() => {
 updateContainerSize();
 window.addEventListener('resize', updateContainerSize);
 window.addEventListener('keydown', handleKeydown);
 animationId = requestAnimationFrame(gameLoop);
});
onUnmounted(() => {
 window.removeEventListener('resize', updateContainerSize);
 window.removeEventListener('keydown', handleKeydown);
 if (animationId)
 cancelAnimationFrame(animationId);
});
</script>
