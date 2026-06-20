export const WEAPONS = {
  pistol: {
    id: 'pistol',
    name: '手枪',
    icon: '🔫',
    description: '轻巧灵活，快速射击',
    accuracy: 0.82,
    fireRate: 280,
    reloadTime: 1200,
    magazineSize: 12,
    bulletSpeed: 900,
    spread: 12,
    recoil: 6,
    swayMultiplier: 0.7,
    auto: false,
    damage: 1
  },
  rifle: {
    id: 'rifle',
    name: '步枪',
    icon: '🎯',
    description: '均衡性能，稳定输出',
    accuracy: 0.88,
    fireRate: 130,
    reloadTime: 2000,
    magazineSize: 30,
    bulletSpeed: 1200,
    spread: 6,
    recoil: 3,
    swayMultiplier: 0.85,
    auto: true,
    damage: 1
  },
  sniper: {
    id: 'sniper',
    name: '狙击枪',
    icon: '🔭',
    description: '精准致命，一击必杀',
    accuracy: 0.97,
    fireRate: 1200,
    reloadTime: 2800,
    magazineSize: 5,
    bulletSpeed: 2000,
    spread: 1.5,
    recoil: 12,
    swayMultiplier: 1.3,
    auto: false,
    damage: 2
  },
  shotgun: {
    id: 'shotgun',
    name: '霰弹枪',
    icon: '💥',
    description: '近距离散射，面杀伤',
    accuracy: 0.55,
    fireRate: 700,
    reloadTime: 2500,
    magazineSize: 6,
    bulletSpeed: 700,
    spread: 35,
    recoil: 10,
    swayMultiplier: 0.6,
    auto: false,
    pellets: 6,
    damage: 0.6
  }
}

export const SCENES = {
  indoor: {
    id: 'indoor',
    name: '室内靶场',
    icon: '🏛️',
    description: '近距离快速射击，光线充足',
    targetDistance: 0.38,
    targetSize: 70,
    targetCount: 1,
    baseSpeed: 3,
    windEffect: 0,
    bgGradient: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 30%, #1a1a2e 60%, #2a1d0d 100%)',
    skyGradient: 'linear-gradient(180deg, #0d1b2a 0%, #1b263b 60%, #2a3a50 100%)',
    groundGradient: 'linear-gradient(180deg, #3d2914 0%, #2a1d0d 100%)',
    overlayOpacity: 0.05,
    lightingClass: 'lighting-bright'
  },
  outdoor: {
    id: 'outdoor',
    name: '户外靶场',
    icon: '🏔️',
    description: '远距离精准射击，风力影响弹道',
    targetDistance: 0.28,
    targetSize: 50,
    targetCount: 2,
    baseSpeed: 4,
    windEffect: 0.35,
    bgGradient: 'linear-gradient(180deg, #1a2744 0%, #2d4159 30%, #3a506b 55%, #4a6670 100%)',
    skyGradient: 'linear-gradient(180deg, #0d1b2a 0%, #1b263b 40%, #415a77 70%, #778da9 100%)',
    groundGradient: 'linear-gradient(180deg, rgba(60,40,20,0.3) 0%, #3d2914 50%, #2a1d0d 100%)',
    overlayOpacity: 0,
    lightingClass: 'lighting-day'
  },
  night: {
    id: 'night',
    name: '夜间靶场',
    icon: '🌙',
    description: '暗光环境，目标微光可见',
    targetDistance: 0.35,
    targetSize: 60,
    targetCount: 1,
    baseSpeed: 3.5,
    windEffect: 0.1,
    bgGradient: 'linear-gradient(180deg, #050510 0%, #0a0a1a 30%, #0d0d20 60%, #0a0a15 100%)',
    skyGradient: 'linear-gradient(180deg, #020208 0%, #0a0a18 50%, #101025 100%)',
    groundGradient: 'linear-gradient(180deg, #0d0d15 0%, #080810 100%)',
    overlayOpacity: 0.25,
    lightingClass: 'lighting-dark'
  }
}

export const MOVEMENT_PATTERNS = {
  constant: {
    id: 'constant',
    name: '匀速',
    icon: '↔',
    description: '等速直线往返',
    color: '#4ecdc4'
  },
  variable: {
    id: 'variable',
    name: '变速',
    icon: '⚡',
    description: '加速减速交替',
    color: '#ffd700'
  },
  flash: {
    id: 'flash',
    name: '闪现',
    icon: '✦',
    description: '瞬移到随机位置',
    color: '#ff6b6b'
  },
  zigzag: {
    id: 'zigzag',
    name: '折返',
    icon: '⚡',
    description: '不规则变向移动',
    color: '#a29bfe'
  }
}

export const AI_PROFILES = {
  easy: {
    id: 'easy',
    name: '新手',
    reactionTime: 2000,
    accuracy: 0.3,
    fireRate: 3000,
    scorePerShot: [0, 1, 1, 1, 5, 5, 6, 7, 8, 9],
    color: '#4ecdc4'
  },
  medium: {
    id: 'medium',
    name: '熟练',
    reactionTime: 1200,
    accuracy: 0.55,
    fireRate: 2000,
    scorePerShot: [0, 0, 1, 5, 5, 6, 6, 7, 8, 9],
    color: '#ffd700'
  },
  hard: {
    id: 'hard',
    name: '专家',
    reactionTime: 600,
    accuracy: 0.78,
    fireRate: 1200,
    scorePerShot: [0, 0, 5, 5, 6, 7, 7, 8, 9, 10],
    color: '#ff6b6b'
  }
}

export const AI_NAMES = [
  '张伟', '李娜', '王磊', '刘洋', '陈静',
  '杨帆', '赵鹏', '黄莉', '周军', '吴敏',
  '徐超', '孙芳', '马强', '朱丽', '胡明'
]

export const GAME_MODES = {
  free: {
    id: 'free',
    name: '自由射击',
    icon: '🎯',
    description: '自由练习，无时间限制',
    hasTimer: false,
    showAI: false,
    showLead: true
  },
  training: {
    id: 'training',
    name: '训练模式',
    icon: '📚',
    description: '移动靶预判练习，辅助提示',
    hasTimer: false,
    showAI: false,
    showLead: true,
    showTrajectory: true,
    showHitZones: true
  },
  competition: {
    id: 'competition',
    name: '在线比赛',
    icon: '🏆',
    description: '60秒限时对抗赛',
    hasTimer: true,
    matchDuration: 60,
    showAI: true,
    showLead: false
  }
}

export const RING_THRESHOLDS = [
  { max: 0.1, ring: 10, label: '完美!', cls: 'popup-10' },
  { max: 0.25, ring: 9, label: '优秀!', cls: 'popup-9' },
  { max: 0.4, ring: 8, label: '优良!', cls: 'popup-8' },
  { max: 0.55, ring: 7, label: '良好!', cls: 'popup-7' },
  { max: 0.7, ring: 6, label: '及格!', cls: 'popup-6' },
  { max: 0.85, ring: 5, label: '命中!', cls: 'popup-5' },
  { max: 1.0, ring: 1, label: '擦边!', cls: 'popup-1' }
]

export const BREATHING_CONFIG = {
  cycleDuration: 4000,
  swayAmplitude: 18,
  holdBreathMax: 3000,
  holdBreathSteadyTime: 400,
  fatigueThreshold: 2500,
  fatigueMultiplier: 2.5
}
