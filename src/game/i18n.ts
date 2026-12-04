import {
  BiomeId,
  CrateId,
  LanguageCode,
  RelicFamily,
  RelicTier,
  UpgradeId,
} from './types';

export interface Translations {
  hud: {
    gold: string;
    shards: string;
    depth: string;
    timer: string;
    instability: string;
    extract: string;
    forgeBtn: string;
    mute: string;
    unmute: string;
    settings: string;
    collapseWarning: string;
  };
  controls: {
    aimHint: string;
    steerHint: string;
    launchCore: string;
    launchShort: string;
    slamKey: string;
    slamShort: string;
    charging: string;
    extractKey: string;
    extractShort: string;
    steerPad: string;
  };
  workshop: {
    title: string;
    campTier: string;
    tabUpgrades: string;
    tabForge: string;
    tabCodex: string;
    maxReach: string;
    impact: string;
    goldYield: string;
    maxDepth: string;
    rigUpgrades: string;
    maxed: string;
    lv: string;
    strataElevator: string;
    selectDiveDepth: string;
    valueMult: string;
    active: string;
    select: string;
    forgedFromCrate: string;
    relicCratesTitle: string;
    owned: string;
    openOwned: string;
    forgeCost: string;
    mergeForgeTitle: string;
    mergeAll: string;
    forgedCount: (n: number) => string;
    openCratesHint: string;
    total: string;
    merge3to1: string;
    dioramaTitle: string;
    stage: string;
    next: string;
    workshopScore: string;
    dioramaMaxed: string;
    codexTitle: string;
    found: string;
    undiscovered: string;
    codexHint: (biomeName: string) => string;
    prestigeTitle: string;
    seals: string;
    prestigeDesc: string;
    prestigeBtnReady: string;
    prestigeBtnLocked: string;
    closeWorkshop: string;
  };
  modal: {
    collapseTitle: string;
    autoSalvageIn: (s: string) => string;
    collapseDesc: string;
    atRiskGold: string;
    salvage25: string;
    takeSalvage: string;
    rescueAd: string;
    rescueOff: string;
    rescueInactiveNotice: string;
    rescueUnavailable: string;
    doubleInactiveNotice: string;
    outcomeExtracted: string;
    outcomeRescued: string;
    outcomeSalvaged: string;
    peakDepth: string;
    strataCleared: string;
    crates: string;
    codexFound: string;
    nextDive: string;
    doubleAd: string;
    doubleOff: string;
  };
  settings: {
    title: string;
    language: string;
    controlLayout: string;
    auto: string;
    desktop: string;
    touch: string;
    soundEffects: string;
    screenShake: string;
    resetSave: string;
    resetConfirmText: string;
    cancel: string;
    confirmReset: string;
    close: string;
    howToPlay: string;
  };
  tutorial: {
    title: string;
    intro: string;
    steps: Array<{ title: string; body: string }>;
    gotIt: string;
    close: string;
  };
  engine: {
    tremor: string;
    blast: string;
    shard: string;
    crate: string;
    relicPrefix: string;
  };
  biomes: Record<BiomeId, { name: string; subtitle: string }>;
  upgrades: Record<UpgradeId, { name: string; description: string }>;
  relicTiers: Record<RelicTier, { name: string; badge: string }>;
  relicFamilies: Record<RelicFamily, { name: string; statLabel: string }>;
  crates: Record<CrateId, { name: string; description: string }>;
  diorama: Array<{ name: string; detail: string }>;
  codex: Record<string, { name: string; bonusText: string; lore: string }>;
}

const EN: Translations = {
  hud: {
    gold: 'Gold',
    shards: 'Shards',
    depth: 'Depth',
    timer: 'Timer',
    instability: 'Instability',
    extract: 'Extract',
    forgeBtn: 'Workshop',
    mute: 'Mute audio',
    unmute: 'Unmute audio',
    settings: 'Settings',
    collapseWarning: 'Shaft collapsing — Extract now!',
  },
  controls: {
    aimHint: 'Aim with Mouse or A / D',
    steerHint: 'Steer: A / D or Mouse',
    launchCore: 'Launch Core (Space / Click)',
    launchShort: 'Launch',
    slamKey: 'Slam (Space)',
    slamShort: 'Slam',
    charging: 'Charging',
    extractKey: 'Extract (E)',
    extractShort: 'Extract',
    steerPad: 'STEER',
  },
  workshop: {
    title: 'Surface Station',
    campTier: 'Camp Tier',
    tabUpgrades: 'Upgrades',
    tabForge: 'Workshop',
    tabCodex: 'Collection',
    maxReach: 'Max Reach',
    impact: 'Impact',
    goldYield: 'Gold Yield',
    maxDepth: 'Max Depth',
    rigUpgrades: 'Rig Upgrades',
    maxed: 'Maxed',
    lv: 'Lv',
    strataElevator: 'Shaft Strata Elevator',
    selectDiveDepth: 'Select dive depth',
    valueMult: 'Value',
    active: 'Active',
    select: 'Select',
    forgedFromCrate: 'Forged from Crate',
    relicCratesTitle: 'Relic Crates (Transparent Odds)',
    owned: 'owned',
    openOwned: 'Open Owned',
    forgeCost: 'Forge',
    mergeForgeTitle: '3-in-1 Merge Forge',
    mergeAll: 'Merge All',
    forgedCount: (n) => `Forged ${n} upgraded relic${n > 1 ? 's' : ''}`,
    openCratesHint: 'Open crates to forge this relic line.',
    total: 'total',
    merge3to1: 'Merge 3→1',
    dioramaTitle: 'Surface Camp Diorama',
    stage: 'Stage',
    next: 'Next',
    workshopScore: 'Workshop Score',
    dioramaMaxed: 'Grand Observatory fully constructed above the shaft.',
    codexTitle: 'Artifact Collection',
    found: 'Found',
    undiscovered: 'Undiscovered Artifact',
    codexHint: (biomeName) => `Break ancient crates inside ${biomeName} to uncover.`,
    prestigeTitle: 'Grand Charter Prestige',
    seals: 'Seals',
    prestigeDesc:
      'Sign a fresh Guild Charter: resets Gold & Rig Upgrades for +1 Mastery Seal (+25% Gold, +15% Impact permanently). Keeps all Forged Relics & Collection items.',
    prestigeBtnReady: 'Sign Grand Charter (+1 Seal)',
    prestigeBtnLocked: 'Reach 235m Depth or Lv 22 Total Upgrades',
    closeWorkshop: 'Close Workshop',
  },
  modal: {
    collapseTitle: 'Shaft Instability Critical',
    autoSalvageIn: (s) => `Auto-salvage in ${s}s`,
    collapseDesc:
      'Seismic collapse cut the dive short before extraction. Bank 25% emergency salvage or use an emergency winch rescue when live.',
    atRiskGold: 'At-Risk Gold',
    salvage25: '25% Salvage',
    takeSalvage: 'Take 25% Salvage',
    rescueAd: 'Rescue 100% (Ad)',
    rescueOff: 'Rescue (SDK Off)',
    rescueInactiveNotice: 'Rewarded rescue hook is inactive prior to CrazyGames SDK approval.',
    rescueUnavailable: 'Rescue unavailable right now.',
    doubleInactiveNotice: '2x Loot rewarded hook is inactive prior to CrazyGames SDK approval.',
    outcomeExtracted: 'Haul Extracted Safely',
    outcomeRescued: 'Emergency Winch Rescue',
    outcomeSalvaged: 'Emergency Salvage Banked',
    peakDepth: 'Peak Depth',
    strataCleared: 'Strata Cleared',
    crates: 'Crates',
    codexFound: 'Collection Artifact Discovered',
    nextDive: 'Next Dive',
    doubleAd: '2x Haul (Ad)',
    doubleOff: '2x Haul (SDK Off)',
  },
  settings: {
    title: 'Settings',
    language: 'Language',
    controlLayout: 'Control Layout',
    auto: 'Auto',
    desktop: 'Desktop',
    touch: 'Touch',
    soundEffects: 'Sound Effects',
    screenShake: 'Impact Screen Shake',
    resetSave: 'Reset Save Progress',
    resetConfirmText: 'Erase all upgrades, relics, and gold permanently?',
    cancel: 'Cancel',
    confirmReset: 'Confirm Reset',
    close: 'Close Settings',
    howToPlay: 'How to Play (Guide)',
  },
  tutorial: {
    title: 'How to Play Deep Haul',
    intro:
      'Launch your brass magnet core down the quarry shaft, smash ore and relic crates, and extract safely before time runs out or the shaft collapses.',
    steps: [
      {
        title: '1. Aim & Launch',
        body: 'Aim with the mouse, A / D, or the touch pad, then click, press Space, or tap Launch to drop the core.',
      },
      {
        title: '2. Smash, Steer & Slam',
        body: 'Steer into gold veins, crystal shards, powder kegs, and crates. Press Space or Slam for a shockwave that breaks rock and pulls nearby loot.',
      },
      {
        title: '3. Extract Before Collapse',
        body: 'Watch the Timer and Instability meter. Once you have loot, press E or Extract anytime to reel up and bank 100% of your haul.',
      },
      {
        title: '4. Upgrade & Merge 3-in-1',
        body: 'Spend Gold on rig upgrades to dig deeper, open Relic Crates with Shards, and merge 3 matching relics into stronger tiers.',
      },
      {
        title: '5. Sign Charter Seals (Prestige)',
        body: 'Once you reach 235m depth or Lv 22 total upgrades, you can sign a Grand Charter in the Collection tab. This resets your Gold, Rig Upgrades, and unlocked zones in exchange for a permanent Mastery Seal (+25% Gold & +15% Impact forever), while keeping all Forged Relics and Collection items.',
      },
    ],
    gotIt: 'Got It',
    close: 'Close guide',
  },
  engine: {
    tremor: 'TREMOR',
    blast: 'BLAST!',
    shard: 'Shard',
    crate: '+1 Crate!',
    relicPrefix: 'RELIC:',
  },
  biomes: {
    sandstone: { name: 'Sunlit Sandstone', subtitle: 'Warm limestone terraces & amber pockets' },
    verdant: { name: 'Verdant Root Cavern', subtitle: 'Moss-bound slate & malachite seams' },
    mosaic: { name: 'Sunken Mosaic Vault', subtitle: 'Terracotta masonry & lapis shrines' },
    basalt: { name: 'Deep Basalt Core', subtitle: 'Volcanic columns & glowing citrine veins' },
  },
  upgrades: {
    reach: {
      name: 'Tether Reach',
      description: 'Extends braided brass cable length to reach richer strata.',
    },
    weight: {
      name: 'Core Weight',
      description: 'Boosts hammer smash power and shockwave rock shatter.',
    },
    magnet: {
      name: 'Magnet Radius',
      description: 'Draws loose gold nuggets and relic shards from farther away.',
    },
    stability: {
      name: 'Stability Rig',
      description: 'Adds expedition seconds and dampens seismic instability.',
    },
  },
  relicTiers: {
    1: { name: 'Common', badge: 'Stone-Inlaid' },
    2: { name: 'Uncommon', badge: 'Copper-Bound' },
    3: { name: 'Rare', badge: 'Brass-Gilded' },
    4: { name: 'Epic', badge: 'Amber-Crowned' },
    5: { name: 'Mythic', badge: 'Solar-Heart' },
  },
  relicFamilies: {
    chisel: { name: 'Mason Chisel', statLabel: 'Impact Damage' },
    lodestone: { name: 'Lodestone Coil', statLabel: 'Magnet Radius' },
    gyro: { name: 'Brass Gyro', statLabel: 'Stability Control' },
    idol: { name: 'Sunstone Idol', statLabel: 'Gold & Shard Yield' },
  },
  crates: {
    wooden: {
      name: 'Timber Quarry Crate',
      description: 'Field-packed relics salvaged from upper sandstone strata.',
    },
    brass: {
      name: 'Brass Vault Crate',
      description: 'Riveted workshop chest with guaranteed Uncommon+ odds boost.',
    },
    royal: {
      name: 'Gilded Charter Crate',
      description: 'Master guild coffer tuned for Rare, Epic, and Mythic relics.',
    },
  },
  diorama: [
    { name: 'Surveyor Tripod', detail: 'Basic canvas tarp and hand winch' },
    { name: 'Timber Winch House', detail: 'Reinforced cedar frame & tool rack' },
    { name: 'Brass Steam Crane', detail: 'Pressurized brass pulley & pressure gauge' },
    { name: 'Lantern Camp & Rail', detail: 'Warm amber string lanterns & ore cart' },
    { name: 'Relic Smelter Stack', detail: 'Active brick chimney & anvil forge' },
    { name: 'Grand Charter Tower', detail: 'Guild banners & master observatory cupola' },
  ],
  codex: {
    amber_compass: {
      name: 'Amber Sun-Compass',
      bonusText: '+6% Gold Yield',
      lore: 'Resin-sealed brass dial used by early mesa surveyors.',
    },
    carved_scarab: {
      name: 'Ochre Quarry Seal',
      bonusText: '+5% Impact Damage',
      lore: 'Stamped clay medallion marking an ancient guild shaft.',
    },
    sand_hourglass: {
      name: 'Sandstone Timer',
      bonusText: '+4% Stability Control',
      lore: 'Runs smoothly even during minor tremors.',
    },
    malachite_horn: {
      name: 'Malachite Signal Horn',
      bonusText: '+8% Gold Yield',
      lore: 'Carved greenstone horn carried by cavern timber crews.',
    },
    root_pick: {
      name: 'Ironwood Pickhead',
      bonusText: '+7% Impact Damage',
      lore: 'Petrified oak haft bound in tarnished copper.',
    },
    moss_astrolabe: {
      name: 'Cavern Astrolabe',
      bonusText: '+6% Stability Control',
      lore: 'Tracks subterranean air currents with quiet precision.',
    },
    lapis_tile: {
      name: 'Lapis Guild Keystone',
      bonusText: '+10% Gold Yield',
      lore: 'Inlaid vault tile speckled with pyrite gold.',
    },
    terracotta_maul: {
      name: 'Gilded Vault Maul',
      bonusText: '+9% Impact Damage',
      lore: 'Balanced ceremonial weight repurposed for deep masonry.',
    },
    mosaic_plumb: {
      name: 'Archivist Plumb Bob',
      bonusText: '+7% Stability Control',
      lore: 'Keeps tether drops steady through tiled chambers.',
    },
    citrine_core: {
      name: 'Citrine Furnace Heart',
      bonusText: '+14% Gold Yield',
      lore: 'Warm crystal prism forged under volcanic pressure.',
    },
    obsidian_anvil: {
      name: 'Obsidian Forge Wedge',
      bonusText: '+12% Impact Damage',
      lore: 'Fractures basalt pillars on contact.',
    },
    basalt_regulator: {
      name: 'Thermal Brass Regulator',
      bonusText: '+10% Stability Control',
      lore: 'Vents deep-shaft heat away from the primary winch.',
    },
  },
};

const ES: Translations = {
  hud: {
    gold: 'Oro',
    shards: 'Esquirlas',
    depth: 'Profundidad',
    timer: 'Tiempo',
    instability: 'Inestabilidad',
    extract: 'Extraer',
    forgeBtn: 'Taller',
    mute: 'Silenciar audio',
    unmute: 'Activar audio',
    settings: 'Configuración',
    collapseWarning: '¡El pozo está por derrumbarse — Extrae ya!',
  },
  controls: {
    aimHint: 'Apunta con el ratón o A / D',
    steerHint: 'Dirige: A / D o Ratón',
    launchCore: 'Lanzar Núcleo (Espacio / Clic)',
    launchShort: 'Lanzar',
    slamKey: 'Golpe (Espacio)',
    slamShort: 'Golpe',
    charging: 'Cargando',
    extractKey: 'Extraer (E)',
    extractShort: 'Extraer',
    steerPad: 'DIRIGIR',
  },
  workshop: {
    title: 'Base de Superficie',
    campTier: 'Nivel de Campamento',
    tabUpgrades: 'Mejoras',
    tabForge: 'Taller',
    tabCodex: 'Colección',
    maxReach: 'Alcance Máx.',
    impact: 'Impacto',
    goldYield: 'Bonif. de Oro',
    maxDepth: 'Prof. Máx.',
    rigUpgrades: 'Mejoras del Torno',
    maxed: 'Máximo',
    lv: 'Nv',
    strataElevator: 'Ascensor de Estratos',
    selectDiveDepth: 'Elegir profundidad',
    valueMult: 'Valor',
    active: 'Activo',
    select: 'Elegir',
    forgedFromCrate: 'Forjado de Caja',
    relicCratesTitle: 'Cajas de Reliquias (Probabilidades)',
    owned: 'en almacén',
    openOwned: 'Abrir',
    forgeCost: 'Forjar',
    mergeForgeTitle: 'Forja de Fusión 3 en 1',
    mergeAll: 'Fusionar Todo',
    forgedCount: (n) => `Forjada${n > 1 ? 's' : ''} ${n} reliquia${n > 1 ? 's' : ''} superior${n > 1 ? 'es' : ''}`,
    openCratesHint: 'Abre cajas para forjar esta familia de reliquias.',
    total: 'total',
    merge3to1: 'Fusionar 3→1',
    dioramaTitle: 'Diorama del Campamento',
    stage: 'Etapa',
    next: 'Siguiente',
    workshopScore: 'Puntos de Taller',
    dioramaMaxed: 'Gran Observatorio completado sobre el pozo.',
    codexTitle: 'Colección de Artefactos',
    found: 'Hallados',
    undiscovered: 'Artefacto sin descubrir',
    codexHint: (biomeName) => `Rompe cajas antiguas en ${biomeName} para descubrirlo.`,
    prestigeTitle: 'Prestigio: Gran Carta',
    seals: 'Sellos',
    prestigeDesc:
      'Firma una nueva Carta del Gremio: reinicia Oro y Mejoras del Torno por +1 Sello de Maestría (+25% Oro, +15% Impacto permanente). Conserva tus Reliquias y Colección.',
    prestigeBtnReady: 'Firmar Gran Carta (+1 Sello)',
    prestigeBtnLocked: 'Alcanza 235m o Nv 22 en Mejoras Totales',
    closeWorkshop: 'Cerrar Taller',
  },
  modal: {
    collapseTitle: 'Inestabilidad Crítica del Pozo',
    autoSalvageIn: (s) => `Rescate automático en ${s}s`,
    collapseDesc:
      'El derrumbe sísmico detuvo la incursión antes de extraer. Asegura un 25% de salvamento o usa un rescate de torno cuando esté activo.',
    atRiskGold: 'Oro en Riesgo',
    salvage25: 'Salvamento 25%',
    takeSalvage: 'Tomar 25% Salvamento',
    rescueAd: 'Rescate 100% (Anuncio)',
    rescueOff: 'Rescate (SDK Inactivo)',
    rescueInactiveNotice: 'El rescate con recompensa está desactivado antes de aprobar el SDK de CrazyGames.',
    rescueUnavailable: 'Rescate no disponible ahora.',
    doubleInactiveNotice: 'El bono de botín 2x está desactivado antes de aprobar el SDK de CrazyGames.',
    outcomeExtracted: 'Botín Extraído a Salvo',
    outcomeRescued: 'Rescate de Emergencia',
    outcomeSalvaged: 'Salvamento Asegurado',
    peakDepth: 'Profundidad Máxima',
    strataCleared: 'Bloques Rotos',
    crates: 'Cajas',
    codexFound: 'Artefacto de Colección Descubierto',
    nextDive: 'Siguiente Inmersión',
    doubleAd: 'Botín 2x (Anuncio)',
    doubleOff: 'Botín 2x (SDK Inactivo)',
  },
  settings: {
    title: 'Configuración',
    language: 'Idioma',
    controlLayout: 'Controles',
    auto: 'Auto',
    desktop: 'Escritorio',
    touch: 'Táctil',
    soundEffects: 'Efectos de Sonido',
    screenShake: 'Vibración de Impacto',
    resetSave: 'Reiniciar Progreso',
    resetConfirmText: '¿Borrar permanentemente todo el oro, mejoras y reliquias?',
    cancel: 'Cancelar',
    confirmReset: 'Confirmar Reinicio',
    close: 'Cerrar Configuración',
    howToPlay: 'Cómo Jugar (Tutorial)',
  },
  tutorial: {
    title: 'Cómo Jugar a Deep Haul',
    intro:
      'Lanza tu núcleo magnético de latón por el pozo, rompe vetas de mineral y cajas antiguas, y extrae tu botín a tiempo antes de que el pozo se derrumbe.',
    steps: [
      {
        title: '1. Apunta y Lanza',
        body: 'Apunta con el ratón, A / D o la palanca táctil, y haz clic, pulsa Espacio o toca Lanzar para soltar el núcleo.',
      },
      {
        title: '2. Rompe, Dirige y Golpea',
        body: 'Dirige el núcleo hacia oro, esquirlas, barriles explosivos y cajas. Usa Espacio o Golpe para crear una onda expansiva y atraer el botín cercano.',
      },
      {
        title: '3. Extrae a Tiempo',
        body: 'Vigila el Tiempo y la Inestabilidad. Apenas juntes botín, pulsa E o Extraer en cualquier momento para subir y asegurar el 100% de tus recursos.',
      },
      {
        title: '4. Mejora y Fusiona 3 en 1',
        body: 'Usa Oro en el taller para bajar más profundo, abre Cajas con Esquirlas y fusiona 3 reliquias iguales para crear versiones más poderosas.',
      },
      {
        title: '5. Firmar Sellos de Prestigio',
        body: 'Al llegar a 235m o Nv 22 de mejoras totales, podrás firmar una Gran Carta en la pestaña Colección. Esto reinicia tu Oro, Mejoras del Torno y zonas desbloqueadas a cambio de +1 Sello permanente (+25% Oro y +15% Impacto para siempre), conservando tus Reliquias y tu Colección.',
      },
    ],
    gotIt: 'Entendido',
    close: 'Cerrar guía',
  },
  engine: {
    tremor: 'TEMBLOR',
    blast: '¡EXPLOSIÓN!',
    shard: 'Esquirla',
    crate: '+1 Caja!',
    relicPrefix: 'RELIQUIA:',
  },
  biomes: {
    sandstone: { name: 'Arenisca Soleada', subtitle: 'Terrazas cálidas de caliza y vetas de ámbar' },
    verdant: { name: 'Caverna de Raíces', subtitle: 'Pizarra con musgo y filones de malaquita' },
    mosaic: { name: 'Bóveda de Mosaico', subtitle: 'Mampostería de terracota y altares de lapislázuli' },
    basalt: { name: 'Núcleo de Basalto', subtitle: 'Columnas volcánicas y vetas ardientes de citrino' },
  },
  upgrades: {
    reach: {
      name: 'Alcance del Cable',
      description: 'Extiende el cable de latón trenzado para alcanzar estratos más ricos.',
    },
    weight: {
      name: 'Peso del Núcleo',
      description: 'Aumenta el daño de impacto y la onda expansiva sobre la roca.',
    },
    magnet: {
      name: 'Radio Magnético',
      description: 'Atrae pepitas de oro y esquirlas desde mayor distancia.',
    },
    stability: {
      name: 'Torno Estabilizador',
      description: 'Suma segundos de expedición y reduce la inestabilidad sísmica.',
    },
  },
  relicTiers: {
    1: { name: 'Común', badge: 'Engaste de Piedra' },
    2: { name: 'Poco Común', badge: 'Forja de Cobre' },
    3: { name: 'Rara', badge: 'Baño de Latón' },
    4: { name: 'Épica', badge: 'Corona de Ámbar' },
    5: { name: 'Mítica', badge: 'Corazón Solar' },
  },
  relicFamilies: {
    chisel: { name: 'Cincel del Cantero', statLabel: 'Daño de Impacto' },
    lodestone: { name: 'Bobina Imán', statLabel: 'Radio Magnético' },
    gyro: { name: 'Giroscopio de Latón', statLabel: 'Estabilidad' },
    idol: { name: 'Ídolo de Piedra Solar', statLabel: 'Oro y Esquirlas' },
  },
  crates: {
    wooden: {
      name: 'Caja de Madera de Cantera',
      description: 'Reliquias rescatadas de los estratos superiores de arenisca.',
    },
    brass: {
      name: 'Cofre de Latón Reforzado',
      description: 'Arcón remachado con mayor probabilidad de rareza Poco Común o superior.',
    },
    royal: {
      name: 'Cofre Real del Gremio',
      description: 'Cofre maestro calibrado para reliquias Raras, Épicas y Míticas.',
    },
  },
  diorama: [
    { name: 'Trípode de Agrimensor', detail: 'Toldo de lona básico y torno manual' },
    { name: 'Caseta de Torno', detail: 'Estructura reforzada de cedro y herramientas' },
    { name: 'Grúa de Vapor de Latón', detail: 'Polea presurizada y manómetro' },
    { name: 'Campamento de Faroles', detail: 'Guirnalda cálida de faroles y vagoneta' },
    { name: 'Chimenea de Fundición', detail: 'Horno de ladrillo activo y yunque de forja' },
    { name: 'Torre de la Gran Carta', detail: 'Estandartes del gremio y cúpula observatorio' },
  ],
  codex: {
    amber_compass: {
      name: 'Brújula Solar de Ámbar',
      bonusText: '+6% de Oro',
      lore: 'Dial de latón sellado en resina usado por los primeros topógrafos.',
    },
    carved_scarab: {
      name: 'Sello Ocre de Cantera',
      bonusText: '+5% Daño de Impacto',
      lore: 'Medallón de arcilla que marcaba los antiguos pozos del gremio.',
    },
    sand_hourglass: {
      name: 'Reloj de Arenisca',
      bonusText: '+4% Estabilidad',
      lore: 'Mide el tiempo con firmeza incluso durante temblores leves.',
    },
    malachite_horn: {
      name: 'Cuerno de Malaquita',
      bonusText: '+8% de Oro',
      lore: 'Cuerno tallado en piedra verde usado por las cuadrillas subterráneas.',
    },
    root_pick: {
      name: 'Pico de Madera Férrea',
      bonusText: '+7% Daño de Impacto',
      lore: 'Cabeza petrificada reforzada con cobre envejecido.',
    },
    moss_astrolabe: {
      name: 'Astrolabio de Caverna',
      bonusText: '+6% Estabilidad',
      lore: 'Detecta corrientes de aire profundas con total precisión.',
    },
    lapis_tile: {
      name: 'Clave de Lapislázuli',
      bonusText: '+10% de Oro',
      lore: 'Azulejo de bóveda incrustado con motas de pirita dorada.',
    },
    terracotta_maul: {
      name: 'Mazo Dorado de Bóveda',
      bonusText: '+9% Daño de Impacto',
      lore: 'Contrapeso ceremonial adaptado para mampostería profunda.',
    },
    mosaic_plumb: {
      name: 'Plomada del Archivista',
      bonusText: '+7% Estabilidad',
      lore: 'Mantiene estable el cable entre cámaras de mosaico.',
    },
    citrine_core: {
      name: 'Corazón de Citrino',
      bonusText: '+14% de Oro',
      lore: 'Prisma cristalino forjado bajo presión volcánica.',
    },
    obsidian_anvil: {
      name: 'Cuña de Obsidiana',
      bonusText: '+12% Daño de Impacto',
      lore: 'Fractura pilares de basalto al primer golpe.',
    },
    basalt_regulator: {
      name: 'Regulador Térmico de Latón',
      bonusText: '+10% Estabilidad',
      lore: 'Disipa el calor profundo lejos del torno principal.',
    },
  },
};

export function getTranslations(lang: LanguageCode = 'en'): Translations {
  return lang === 'es' ? ES : EN;
}
