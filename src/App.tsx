import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CharacterCreator } from './components/CharacterCreator';
import { GameHUD } from './components/GameHUD';
import { GameModals, type ActivePanel } from './components/GameModals';
import { MainMenu } from './components/MainMenu';
import { soundEngine } from './game/audio';
import {
  ACHIEVEMENTS,
  CLASSES,
  DAILY_CHALLENGES,
  DUNGEONS,
  GATHER_NODES,
  HAIR_COLORS,
  ITEMS,
  LORE_MONUMENTS,
  MAX_LEVEL,
  MOUNTS,
  MOUNT_UNLOCK_LEVEL,
  NPCS,
  OVERWORLD_SPAWNS,
  QUESTS,
  RECIPES,
  SKIN_TONES,
  TITLES,
  ZONES,
  classXpForRank,
  createInventoryItem,
  makeUid,
  xpForLevel,
} from './game/data';
import {
  GUILD_PERKS,
  addGuildProgress,
  createGuild,
  loadEconomy,
  promoteGuildMember,
  saveEconomy,
  validateAndCreateListing,
} from './game/economy';
import { GameEngine } from './game/engine';
import {
  getDefaultServerUrl,
  loadTestAccount,
  loginTestAccount,
  networkAdapter,
  saveTestAccount,
  type PartyInvite,
  type PartyMember,
  type RemotePlayerSnapshot,
  type SocialChatMessage,
  type TestAccount,
} from './game/network';
import {
  createNewCharacter,
  deleteCharacter,
  exportSaveJson,
  importSaveJson,
  loadCharacters,
  loadSettings,
  saveSettings,
  todayKey,
  upsertCharacter,
} from './game/storage';
import type {
  CharacterAppearance,
  CharacterSaveData,
  ClassId,
  DamageNumberEvent,
  DungeonId,
  EconomyState,
  EnemyKind,
  EquipSlot,
  GameSettings,
  GuildData,
  HudSnapshot,
  InventoryItem,
  MountId,
  QuestMapArea,
  QuestProgress,
  SceneId,
  WorldEventSnapshot,
} from './game/types';

type Screen = 'menu' | 'creator' | 'playing';

const INITIAL_HUD: HudSnapshot = {
  hp: 200,
  maxHp: 200,
  mp: 100,
  maxMp: 100,
  dodgeCooldown: 0,
  dodgeMaxCooldown: 1.8,
  skillCooldowns: {},
  buffTimer: 0,
  sceneId: 'overworld',
  zoneName: 'Oakhaven Square',
  zoneSubtitle: 'Heart of Valenreach',
  playerX: 0,
  playerZ: 7.5,
  playerYaw: Math.PI,
  target: null,
  interactPrompt: null,
  projected: [],
  dungeonRoom: 0,
  dungeonEnemiesLeft: 0,
  dungeonBossAlive: false,
  inCombat: false,
  isDead: false,
  respawnTimer: 0,
  bossTelegraphText: null,
  bossPhase: 1,
  interruptPrompt: null,
  blockActive: false,
  blockCooldown: 0,
  comboCount: 0,
  comboTimer: 0,
  comboBanner: null,
  activeEvent: null,
  mounted: false,
  activeMountId: null,
};

function addItemsToInventory(inv: InventoryItem[], itemId: string, qty = 1): InventoryItem[] {
  const def = ITEMS[itemId];
  if (!def) return inv;
  const copy = inv.map((it) => ({ ...it }));
  if (def.maxStack && def.maxStack > 1) {
    const existing = copy.find((it) => it.itemId === itemId && it.upgradeLevel === 0);
    if (existing) {
      existing.qty = Math.min(def.maxStack, existing.qty + qty);
      return copy;
    }
  }
  copy.push(createInventoryItem(itemId, qty));
  return copy;
}

function removeItemQty(inv: InventoryItem[], itemId: string, qty: number): InventoryItem[] {
  let rem = qty;
  const out: InventoryItem[] = [];
  for (const it of inv) {
    if (it.itemId === itemId && rem > 0) {
      if (it.qty > rem) {
        out.push({ ...it, qty: it.qty - rem });
        rem = 0;
      } else {
        rem -= it.qty;
      }
    } else {
      out.push({ ...it });
    }
  }
  return out;
}

function evaluateQuestCompletion(char: CharacterSaveData): CharacterSaveData {
  const nextQuests: Record<string, QuestProgress> = {};
  for (const qid of Object.keys(char.quests)) {
    const qp = char.quests[qid];
    const def = QUESTS.find((q) => q.id === qid);
    if (!def || qp.status === 'completed') {
      nextQuests[qid] = qp;
      continue;
    }
    const progress = { ...qp.progress };
    for (const obj of def.objectives) {
      if (obj.kind === 'collect') {
        progress[obj.id] = char.inventory
          .filter((it) => it.itemId === obj.targetId)
          .reduce((s, it) => s + it.qty, 0);
      } else if (obj.kind === 'explore') {
        progress[obj.id] = char.discoveredZones.includes(obj.targetId) ? 1 : 0;
      } else if (obj.kind === 'lore') {
        progress[obj.id] = char.collectedLore.length;
      }
    }
    const allDone = def.objectives.every((o) => (progress[o.id] ?? 0) >= o.required);
    nextQuests[qid] = {
      ...qp,
      progress,
      status: allDone ? 'ready' : 'active',
    };
  }
  return { ...char, quests: nextQuests };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screen, setScreen] = useState<Screen>('menu');
  const [showSelect, setShowSelect] = useState(false);
  const [characters, setCharacters] = useState<CharacterSaveData[]>(() => loadCharacters());
  const [activeChar, setActiveChar] = useState<CharacterSaveData | null>(null);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [panel, setPanel] = useState<ActivePanel>('none');
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [damageNumbers, setDamageNumbers] = useState<DamageNumberEvent[]>([]);
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: 'info' | 'loot' | 'warn' }[]>([]);
  const [zoneBanner, setZoneBanner] = useState<{ name: string; subtitle: string } | null>(null);
  const [showIntroBanner, setShowIntroBanner] = useState(false);
  const [showMenuSettings, setShowMenuSettings] = useState(false);
  const [economy, setEconomy] = useState<EconomyState>(() => loadEconomy());
  const defaultServerUrl = useMemo(() => getDefaultServerUrl(), []);
  const [testAccount, setTestAccount] = useState<TestAccount | null>(() => loadTestAccount());
  const [serverUrl, setServerUrl] = useState<string>(() => loadTestAccount()?.serverUrl ?? getDefaultServerUrl());
  const [mpConnected, setMpConnected] = useState(false);
  const [mpStatusLabel, setMpStatusLabel] = useState('Offline Local Mode');
  const [onlinePlayers, setOnlinePlayers] = useState(0);
  const [maxPlayers, setMaxPlayers] = useState(50);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerSnapshot[]>([]);
  const [partyMembers, setPartyMembers] = useState<PartyMember[]>([]);
  const [pendingInvite, setPendingInvite] = useState<PartyInvite | null>(null);
  const [liveChat, setLiveChat] = useState<SocialChatMessage[]>([
    {
      id: 'sys_init',
      channel: 'system',
      sender: 'Realm',
      text: 'Welcome to Adventures of Questing v0.1.3. Reach Level 10 to unlock mounts (Z), or connect to a live realm for multiplayer.',
      timestamp: Date.now(),
    },
  ]);

  // Character Creator draft state
  const [draftName, setDraftName] = useState('Kaelen');
  const [draftClass, setDraftClass] = useState<ClassId>('warrior');
  const [draftApp, setDraftApp] = useState<CharacterAppearance>({
    gender: 'male',
    hairStyle: 0,
    hairColor: HAIR_COLORS[1],
    face: 0,
    skinTone: SKIN_TONES[1],
    outfit: 0,
  });

  const activeCharRef = useRef<CharacterSaveData | null>(null);
  activeCharRef.current = activeChar;
  const toastSeq = useRef(1);

  const pushToast = useCallback((text: string, tone: 'info' | 'loot' | 'warn' = 'info') => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-4), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const flashZoneBanner = useCallback((name: string, subtitle: string) => {
    setZoneBanner({ name, subtitle });
    window.setTimeout(() => setZoneBanner(null), 3200);
  }, []);

  const updateEconomy = useCallback((updater: (prev: EconomyState) => EconomyState) => {
    setEconomy((prev) => {
      const next = updater(prev);
      saveEconomy(next);
      return next;
    });
  }, []);

  const buildLocalSnapshot = useCallback(
    (char: CharacterSaveData, snap: HudSnapshot = hud): RemotePlayerSnapshot => ({
      playerId: char.id,
      account: testAccount?.accountName ?? 'Guest',
      name: char.name,
      classId: char.classId,
      level: char.level,
      title: char.activeTitleId ? TITLES.find((t) => t.id === char.activeTitleId)?.label : undefined,
      appearance: char.appearance,
      sceneId: snap.sceneId,
      x: snap.playerX,
      y: 0,
      z: snap.playerZ,
      yaw: snap.playerYaw,
      hp: snap.hp,
      maxHp: snap.maxHp,
      mountId: snap.mounted ? snap.activeMountId : null,
    }),
    [hud, testAccount]
  );

  // Wire WebSocket multiplayer adapter callbacks once
  useEffect(() => {
    networkAdapter.setCallbacks({
      onStatusChange: (conn, label, online, max) => {
        setMpConnected(conn);
        setMpStatusLabel(label);
        setOnlinePlayers(online);
        setMaxPlayers(max);
        engineRef.current?.setMultiplayerActive(conn);
      },
      onPlayersSync: (list) => {
        setRemotePlayers(list);
        const myId = activeCharRef.current?.id ?? '';
        engineRef.current?.syncRemotePlayers(list, myId);
      },
      onEnemySnapshot: (sceneId, enemies) => {
        engineRef.current?.applyRemoteEnemySnapshot(sceneId, enemies);
      },
      onEnemyKilled: (evt) => {
        engineRef.current?.applyRemoteEnemyKilled(evt);
      },
      onEnemyRespawn: (evt) => {
        engineRef.current?.applyRemoteEnemyRespawn(evt);
      },
      onChat: (msg) => {
        setLiveChat((prev) => [...prev.slice(-49), msg]);
      },
      onPartyUpdate: (_pid, members) => {
        setPartyMembers(members);
      },
      onPartyInvite: (inv) => {
        setPendingInvite(inv);
        pushToast(`${inv.fromName} invited you to a party!`, 'info');
      },
      onError: (message) => {
        pushToast(message, 'warn');
      },
    });
    return () => {
      networkAdapter.disconnect();
    };
  }, [pushToast]);

  // Seed canonical scene enemies when connecting or changing scenes while playing
  useEffect(() => {
    if (screen !== 'playing' || !mpConnected || !engineRef.current) return;
    networkAdapter.seedEnemies(hud.sceneId, engineRef.current.getSceneEnemySeeds());
  }, [screen, mpConnected, hud.sceneId]);

  // Broadcast throttled local position & state to connected realm server (10 Hz)
  useEffect(() => {
    if (screen !== 'playing' || !activeChar || !mpConnected) return;
    networkAdapter.sendPosition(buildLocalSnapshot(activeChar, hud));
  }, [
    screen,
    activeChar,
    mpConnected,
    hud.playerX,
    hud.playerZ,
    hud.playerYaw,
    hud.hp,
    hud.sceneId,
    hud.mounted,
    hud.activeMountId,
    buildLocalSnapshot,
    hud,
  ]);

  const applyCharUpdate = useCallback(
    (updater: (prev: CharacterSaveData) => CharacterSaveData, persist = false) => {
      setActiveChar((prev) => {
        if (!prev) return prev;
        let next = updater(prev);
        // Daily challenge date reset
        const tk = todayKey();
        if (next.dailyDate !== tk) {
          next = { ...next, dailyDate: tk, dailyProgress: {}, dailyClaimed: [] };
        }
        // Check class unlock milestones (10 classes total)
        const unlocked = new Set(next.unlockedClasses);
        const hollowCount = next.inventory
          .filter((i) => i.itemId === 'hollow_essence')
          .reduce((s, i) => s + i.qty, 0);
        if (!unlocked.has('guardian') && (next.level >= 3 || next.quests['q_briarwood_raid']?.status === 'completed')) {
          unlocked.add('guardian');
          pushToast('Unlocked Class: Guardian!', 'loot');
        }
        if (!unlocked.has('paladin') && (next.level >= 4 || next.dungeonClears >= 1)) {
          unlocked.add('paladin');
          pushToast('Unlocked Class: Paladin!', 'loot');
        }
        if (!unlocked.has('necromancer') && (next.level >= 4 || hollowCount >= 3)) {
          unlocked.add('necromancer');
          pushToast('Unlocked Class: Necromancer!', 'loot');
        }
        if (!unlocked.has('berserker') && (next.level >= 5 || next.kills >= 25)) {
          unlocked.add('berserker');
          pushToast('Unlocked Class: Berserker!', 'loot');
        }
        if (!unlocked.has('sunblade') && (next.level >= 5 || next.bossKills >= 1)) {
          unlocked.add('sunblade');
          pushToast('Unlocked Prestige Class: Sunblade!', 'loot');
        }
        if (!unlocked.has('spellblade') && (next.level >= 6 || next.bossKills >= 2)) {
          unlocked.add('spellblade');
          pushToast('Unlocked Prestige Class: Spellblade!', 'loot');
        }
        // Check automatic title unlocks
        const titles = new Set(next.unlockedTitles);
        const unlockTitle = (tid: string) => {
          if (!titles.has(tid)) {
            titles.add(tid);
            const tDef = TITLES.find((t) => t.id === tid);
            if (tDef) pushToast(`Unlocked Title: «${tDef.label}»`, 'loot');
          }
        };
        if (next.discoveredZones.length >= 8) unlockTitle('t_explorer');
        if (next.collectedLore.length >= 6) unlockTitle('t_loremaster');
        if (next.crafts >= 10) unlockTitle('t_artisan');
        if (next.level >= 10) unlockTitle('t_legend');

        // Auto-unlock starter mount upon reaching Level 10
        const unlockedMounts = new Set<MountId>(next.unlockedMounts);
        let activeMountId: MountId | null = next.activeMountId;
        if (next.level >= MOUNT_UNLOCK_LEVEL && !unlockedMounts.has('oakhaven_steed')) {
          unlockedMounts.add('oakhaven_steed');
          if (!activeMountId) activeMountId = 'oakhaven_steed';
          pushToast('Level 10 reached! Mounts unlocked: Oakhaven Charger (press Z)', 'loot');
        }

        next = evaluateQuestCompletion({
          ...next,
          unlockedClasses: Array.from(unlocked),
          unlockedTitles: Array.from(titles),
          unlockedMounts: Array.from(unlockedMounts),
          activeMountId,
        });
        engineRef.current?.syncCharacterData(next);
        if (persist) {
          setCharacters(upsertCharacter(next));
        }
        return next;
      });
    },
    [pushToast]
  );

  const grantXpAndGold = useCallback(
    (prev: CharacterSaveData, xpGain: number, goldGain: number, classXpGain = 0): CharacterSaveData => {
      let level = prev.level;
      let xp = prev.xp + xpGain;
      let leveledUp = false;
      while (level < MAX_LEVEL && xp >= xpForLevel(level)) {
        xp -= xpForLevel(level);
        level += 1;
        leveledUp = true;
      }
      if (level >= MAX_LEVEL) xp = Math.min(xp, xpForLevel(MAX_LEVEL));

      const cp = { ...prev.classProgress };
      const curCls = cp[prev.classId] ?? { rank: 1, xp: 0 };
      let rank = curCls.rank;
      let cXp = curCls.xp + (classXpGain || Math.round(xpGain * 0.65));
      let rankedUp = false;
      while (cXp >= classXpForRank(rank)) {
        cXp -= classXpForRank(rank);
        rank += 1;
        rankedUp = true;
      }
      cp[prev.classId] = { rank, xp: cXp };

      if (leveledUp) {
        soundEngine.sfxLevelUp();
        pushToast(`Level Up! You are now Level ${level}`, 'loot');
      }
      if (rankedUp) {
        pushToast(`${CLASSES[prev.classId].name} reached Rank ${rank}!`, 'loot');
      }

      return {
        ...prev,
        level,
        xp,
        classProgress: cp,
        gold: prev.gold + goldGain,
        goldEarned: prev.goldEarned + goldGain,
      };
    },
    [pushToast]
  );

  const getQuestMarker = useCallback((npcId: string): '!' | '?' | 'active' | null => {
    const ch = activeCharRef.current;
    if (!ch) return null;
    for (const q of QUESTS) {
      const st = ch.quests[q.id];
      if (st?.status === 'ready' && q.turnInId === npcId) return '?';
    }
    for (const q of QUESTS) {
      const st = ch.quests[q.id];
      const prereqOk = !q.prereqQuestId || ch.quests[q.prereqQuestId]?.status === 'completed';
      if ((!st && q.giverId === npcId && prereqOk) || (st?.status === 'completed' && q.kind === 'repeatable' && q.giverId === npcId)) {
        return '!';
      }
    }
    for (const q of QUESTS) {
      const st = ch.quests[q.id];
      if (st?.status === 'active' && (q.turnInId === npcId || q.giverId === npcId)) return 'active';
    }
    return null;
  }, []);

  // Mount single persistent Three.js GameEngine once
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new GameEngine(mountRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onDamageNumber: (evt) => {
        setDamageNumbers((prev) => [...prev.slice(-18), evt]);
        window.setTimeout(() => {
          setDamageNumbers((prev) => prev.filter((d) => d.id !== evt.id));
        }, 980);
      },
      onEnemyKilled: (kind: EnemyKind, xp, gold, drops) => {
        applyCharUpdate((prev) => {
          let next = grantXpAndGold(prev, xp, gold);
          let inv = next.inventory;
          drops.forEach((d) => {
            inv = addItemsToInventory(inv, d.itemId, d.qty);
            pushToast(`Looted ${ITEMS[d.itemId]?.name ?? d.itemId}${d.qty > 1 ? ` ×${d.qty}` : ''}`, 'loot');
          });
          // Update kill & dummy quest objectives
          const nextQuests = { ...next.quests };
          for (const qid of Object.keys(nextQuests)) {
            const qp = nextQuests[qid];
            if (qp.status !== 'active') continue;
            const def = QUESTS.find((q) => q.id === qid);
            if (!def) continue;
            const prog = { ...qp.progress };
            def.objectives.forEach((obj) => {
              if ((obj.kind === 'kill' || obj.kind === 'dummy') && obj.targetId === kind) {
                prog[obj.id] = (prog[obj.id] ?? 0) + 1;
              }
            });
            nextQuests[qid] = { ...qp, progress: prog };
          }
          const daily = { ...next.dailyProgress };
          if (kind !== 'dummy') {
            daily.kills = (daily.kills ?? 0) + 1;
            if (drops.length > 0) daily.loot = (daily.loot ?? 0) + drops.length;
          }
          const isMajorBoss =
            kind === 'hollow_king' ||
            kind === 'pyroclast' ||
            kind === 'khemra' ||
            kind === 'ymirak' ||
            kind === 'lord_vexis';
          const titles = new Set(next.unlockedTitles);
          if (kind === 'hollow_king') titles.add('t_crypt');
          if (kind === 'ymirak') titles.add('t_frost');
          if (kind === 'pyroclast') titles.add('t_ember');
          if (kind === 'khemra') titles.add('t_pharaoh');
          next = {
            ...next,
            inventory: inv,
            quests: nextQuests,
            kills: kind === 'dummy' ? next.kills : next.kills + 1,
            bossKills: isMajorBoss ? next.bossKills + 1 : next.bossKills,
            lootCollected: next.lootCollected + drops.length,
            unlockedTitles: Array.from(titles),
            dailyProgress: daily,
          };
          return next;
        }, false);
        const ownerId = activeCharRef.current?.id;
        if (ownerId && kind !== 'dummy') {
          const isMajorBoss =
            kind === 'hollow_king' ||
            kind === 'pyroclast' ||
            kind === 'khemra' ||
            kind === 'ymirak' ||
            kind === 'lord_vexis';
          updateEconomy((ep) => ({
            ...ep,
            guild: addGuildProgress(ep.guild, ownerId, {
              kills: 1,
              bosses: isMajorBoss ? 1 : 0,
              xp: isMajorBoss ? 65 : 8,
            }),
          }));
        }
      },
      onZoneDiscovered: (zoneId) => {
        const z = ZONES.find((zn) => zn.id === zoneId);
        if (!z) return;
        flashZoneBanner(z.name, z.subtitle);
        soundEngine.sfxLevelUp();
        applyCharUpdate((prev) => {
          if (prev.discoveredZones.includes(zoneId)) return prev;
          const bonus = grantXpAndGold(prev, 55, 25);
          pushToast(`Discovered ${z.name}! +55 XP`, 'loot');
          return { ...bonus, discoveredZones: [...bonus.discoveredZones, zoneId] };
        }, true);
      },
      onInteractNpc: (npcId) => {
        setActiveNpcId(npcId);
        setPanel('npc');
      },
      onChestOpened: (_chestId, gold, items) => {
        applyCharUpdate((prev) => {
          let inv = prev.inventory;
          items.forEach((it) => {
            inv = addItemsToInventory(inv, it.itemId, it.qty);
            pushToast(`Chest: ${ITEMS[it.itemId]?.name} ×${it.qty}`, 'loot');
          });
          return {
            ...prev,
            inventory: inv,
            gold: prev.gold + gold,
            goldEarned: prev.goldEarned + gold,
            lootCollected: prev.lootCollected + items.length,
          };
        }, true);
      },
      onGatherNode: (_nodeId, itemId, qty, label) => {
        applyCharUpdate((prev) => {
          const inv = addItemsToInventory(prev.inventory, itemId, qty);
          pushToast(`Gathered ${label}: ${ITEMS[itemId]?.name ?? itemId} ×${qty}`, 'loot');
          const gained = grantXpAndGold(prev, 18, 0, 10);
          return {
            ...gained,
            inventory: inv,
            gatheredCount: prev.gatheredCount + 1,
            dailyProgress: {
              ...prev.dailyProgress,
              gather: (prev.dailyProgress.gather ?? 0) + 1,
            },
          };
        }, false);
      },
      onLoreCollected: (loreId) => {
        const lDef = LORE_MONUMENTS.find((l) => l.id === loreId);
        if (!lDef) return;
        applyCharUpdate((prev) => {
          if (prev.collectedLore.includes(loreId)) return prev;
          const g = grantXpAndGold(prev, lDef.rewardXp, lDef.rewardGold, 45);
          pushToast(`Lore Found: ${lDef.title} (+${lDef.rewardXp} XP)`, 'loot');
          return { ...g, collectedLore: [...prev.collectedLore, loreId] };
        }, true);
      },
      onSceneChanged: (sid: SceneId) => {
        applyCharUpdate((prev) => ({ ...prev, sceneId: sid }), true);
      },
      onDungeonCleared: (did: DungeonId) => {
        soundEngine.sfxLevelUp();
        pushToast(`${DUNGEONS[did].name} Cleared! Claim the Sanctum Chest!`, 'loot');
        applyCharUpdate((prev) => ({
          ...prev,
          dungeonClears: prev.dungeonClears + 1,
          dailyProgress: { ...prev.dailyProgress, dungeon: (prev.dailyProgress.dungeon ?? 0) + 1 },
        }), true);
      },
      onEventCleared: (ev: WorldEventSnapshot) => {
        soundEngine.sfxLevelUp();
        applyCharUpdate((prev) => {
          const gained = grantXpAndGold(prev, ev.rewardXp, ev.rewardGold, 90);
          pushToast(`World Event Cleared: ${ev.title}! +${ev.rewardXp} XP, +${ev.rewardGold}g`, 'loot');
          return gained;
        }, true);
        const ownerId = activeCharRef.current?.id;
        if (ownerId) {
          updateEconomy((ep) => ({
            ...ep,
            guild: addGuildProgress(ep.guild, ownerId, { events: 1, xp: 90 }),
          }));
        }
      },
      onBlockParry: (interrupted: boolean) => {
        if (interrupted) {
          pushToast('Parry Interrupt! Boss staggered (+12 MP)', 'loot');
        }
      },
      onComboFinisher: (combo: number) => {
        pushToast(`Combo ×${combo} Finisher!`, 'info');
      },
      onEnemySeedReady: (sid, list) => {
        networkAdapter.seedEnemies(sid, list);
      },
      onLocalEnemyHit: (sid, enemyId, damage, maxHp, respawnTime, x, z) => {
        networkAdapter.sendEnemyHit(sid, enemyId, damage, maxHp, respawnTime, x, z);
      },
      onEnemyPosUpdate: (enemyId, x, z) => {
        networkAdapter.sendEnemyPos(enemyId, x, z);
      },
      onPlayerVitalsChanged: (hp, mp, posX, posZ) => {
        setActiveChar((prev) => (prev ? { ...prev, hp, mp, posX, posZ } : prev));
      },
      onToast: pushToast,
      getQuestMarker,
    });

    engine.setSettings(settings);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push settings updates
  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.setSettings(settings);
  }, [settings]);

  // Sync creator preview when draft changes
  useEffect(() => {
    if (screen === 'creator') {
      engineRef.current?.updateCreatorPreview(draftApp, draftClass);
    }
  }, [screen, draftApp, draftClass]);

  // Pause 3D movement & combat while UI modals are open
  useEffect(() => {
    engineRef.current?.setPaused(panel !== 'none' || showMenuSettings);
  }, [panel, showMenuSettings]);

  // Auto-save active character every 30s
  useEffect(() => {
    if (screen !== 'playing') return;
    const t = window.setInterval(() => {
      if (activeCharRef.current) {
        setCharacters(upsertCharacter(activeCharRef.current));
      }
    }, 30000);
    return () => window.clearInterval(t);
  }, [screen]);

  // Global UI hotkeys while playing
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Escape') {
        setPanel((p) => (p === 'none' ? 'menu' : 'none'));
      } else if (e.code === 'KeyI' || e.code === 'KeyC') {
        setPanel((p) => (p === 'inventory' ? 'none' : 'inventory'));
      } else if (e.code === 'KeyJ') {
        setPanel((p) => (p === 'quests' ? 'none' : 'quests'));
      } else if (e.code === 'KeyK') {
        setPanel((p) => (p === 'classes' ? 'none' : 'classes'));
      } else if (e.code === 'KeyM') {
        setPanel((p) => (p === 'map' ? 'none' : 'map'));
      } else if (e.code === 'KeyG') {
        setPanel((p) => (p === 'social' ? 'none' : 'social'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const startPlayingCharacter = (char: CharacterSaveData) => {
    soundEngine.unlock();
    soundEngine.sfxUi();
    // Auto-start opening story quest on fresh hero
    let prepared = char;
    if (!char.seenIntro && !char.quests['q_first_steps']) {
      prepared = {
        ...char,
        seenIntro: true,
        quests: {
          ...char.quests,
          q_first_steps: {
            questId: 'q_first_steps',
            status: 'active',
            progress: { hit_dummy: 0 },
            completedCount: 0,
          },
        },
        trackedQuestId: 'q_first_steps',
      };
      setShowIntroBanner(true);
    }
    setActiveChar(prepared);
    setCharacters(upsertCharacter(prepared));
    setShowSelect(false);
    setPanel('none');
    setScreen('playing');
    engineRef.current?.startGame(prepared);
    flashZoneBanner('Oakhaven Square', 'Heart of Valenreach');
  };

  const handleCreateHero = () => {
    const hero = createNewCharacter(draftName, draftClass, draftApp);
    startPlayingCharacter(hero);
  };

  const handleEquipItem = (item: InventoryItem) => {
    const def = ITEMS[item.itemId];
    if (!def?.slot) return;
    soundEngine.sfxUi();
    applyCharUpdate((prev) => {
      const slot = def.slot!;
      const currentlyEq = prev.equipped[slot];
      let nextInv = prev.inventory.filter((it) => it.uid !== item.uid);
      if (currentlyEq) nextInv.push(currentlyEq);
      pushToast(`Equipped ${def.name}`, 'info');
      return {
        ...prev,
        equipped: { ...prev.equipped, [slot]: item },
        inventory: nextInv,
      };
    }, true);
  };

  const handleUseItem = (itemId: string) => {
    const def = ITEMS[itemId];
    if (!def || def.category !== 'consumable') return;
    if (!activeChar?.inventory.some((i) => i.itemId === itemId)) return;
    engineRef.current?.healPlayer(def.healHp ?? 0, def.healMp ?? 0);
    applyCharUpdate((prev) => ({
      ...prev,
      inventory: removeItemQty(prev.inventory, itemId, 1),
    }));
  };

  const handleSellItem = (uid: string) => {
    applyCharUpdate((prev) => {
      const target = prev.inventory.find((i) => i.uid === uid);
      if (!target) return prev;
      const def = ITEMS[target.itemId];
      if (!def) return prev;
      const price = Math.max(2, Math.round(def.value * 0.4));
      soundEngine.sfxLoot();
      pushToast(`Sold ${def.name} for ${price}g`, 'loot');
      const nextInv =
        target.qty > 1
          ? prev.inventory.map((i) => (i.uid === uid ? { ...i, qty: i.qty - 1 } : i))
          : prev.inventory.filter((i) => i.uid !== uid);
      return {
        ...prev,
        gold: prev.gold + price,
        goldEarned: prev.goldEarned + price,
        inventory: nextInv,
      };
    }, true);
  };

  const handleBuyItem = (itemId: string) => {
    const def = ITEMS[itemId];
    if (!def) return;
    applyCharUpdate((prev) => {
      if (prev.gold < def.value) {
        pushToast('Not enough gold', 'warn');
        return prev;
      }
      soundEngine.sfxLoot();
      pushToast(`Purchased ${def.name}`, 'loot');
      return {
        ...prev,
        gold: prev.gold - def.value,
        inventory: addItemsToInventory(prev.inventory, itemId, 1),
      };
    }, true);
  };

  const handleCraftRecipe = (recipeId: string) => {
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;
    applyCharUpdate((prev) => {
      if (prev.gold < rec.goldCost) return prev;
      for (const ing of rec.ingredients) {
        const have = prev.inventory.filter((i) => i.itemId === ing.itemId).reduce((s, i) => s + i.qty, 0);
        if (have < ing.qty) return prev;
      }
      let inv = prev.inventory;
      rec.ingredients.forEach((ing) => {
        inv = removeItemQty(inv, ing.itemId, ing.qty);
      });
      inv = addItemsToInventory(inv, rec.resultItemId, rec.qty);
      soundEngine.sfxLevelUp();
      pushToast(`Forged ${ITEMS[rec.resultItemId]?.name}!`, 'loot');
      return {
        ...prev,
        gold: prev.gold - rec.goldCost,
        inventory: inv,
        crafts: prev.crafts + 1,
      };
    }, true);
  };

  const handleUpgradeEquipped = (slot: EquipSlot) => {
    applyCharUpdate((prev) => {
      const eq = prev.equipped[slot];
      if (!eq || eq.upgradeLevel >= 5) return prev;
      const cost = 45 + eq.upgradeLevel * 55;
      const ore = prev.inventory.filter((i) => i.itemId === 'iron_ore').reduce((s, i) => s + i.qty, 0);
      if (prev.gold < cost) {
        pushToast(`Need ${cost}g to upgrade`, 'warn');
        return prev;
      }
      if (ore < 1) {
        pushToast('Need 1 Iron Ore to upgrade', 'warn');
        return prev;
      }
      soundEngine.sfxLevelUp();
      pushToast(`Upgraded ${ITEMS[eq.itemId]?.name} to +${eq.upgradeLevel + 1}!`, 'loot');
      return {
        ...prev,
        gold: prev.gold - cost,
        inventory: removeItemQty(prev.inventory, 'iron_ore', 1),
        crafts: prev.crafts + 1,
        equipped: {
          ...prev.equipped,
          [slot]: { ...eq, upgradeLevel: eq.upgradeLevel + 1 },
        },
      };
    }, true);
  };

  const handleAcceptQuest = (questId: string) => {
    if (questId === '__open_classes__') {
      setPanel('classes');
      return;
    }
    const def = QUESTS.find((q) => q.id === questId);
    if (!def) return;
    soundEngine.sfxUi();
    applyCharUpdate((prev) => {
      const initProg: Record<string, number> = {};
      def.objectives.forEach((o) => (initProg[o.id] = 0));
      pushToast(`Accepted: ${def.title}`, 'info');
      return {
        ...prev,
        trackedQuestId: def.id,
        quests: {
          ...prev.quests,
          [def.id]: {
            questId: def.id,
            status: 'active',
            progress: initProg,
            completedCount: prev.quests[def.id]?.completedCount ?? 0,
          },
        },
      };
    }, true);
  };

  const handleTurnInQuest = (questId: string) => {
    const def = QUESTS.find((q) => q.id === questId);
    if (!def) return;
    soundEngine.sfxLevelUp();
    applyCharUpdate((prev) => {
      const qp = prev.quests[questId];
      if (!qp || qp.status !== 'ready') return prev;
      let next = grantXpAndGold(prev, def.reward.xp, def.reward.gold, def.reward.classXp ?? 80);
      let inv = next.inventory;
      def.reward.items?.forEach((it) => {
        inv = addItemsToInventory(inv, it.itemId, it.qty);
        pushToast(`Reward: ${ITEMS[it.itemId]?.name} ×${it.qty}`, 'loot');
      });
      const titles = new Set(next.unlockedTitles);
      if (def.reward.titleId) {
        titles.add(def.reward.titleId);
        const tDef = TITLES.find((t) => t.id === def.reward.titleId);
        if (tDef) pushToast(`Title Unlocked: «${tDef.label}»`, 'loot');
      }
      next = {
        ...next,
        inventory: inv,
        unlockedTitles: Array.from(titles),
        quests: {
          ...next.quests,
          [questId]: {
            ...qp,
            status: 'completed',
            completedCount: qp.completedCount + 1,
          },
        },
        dailyProgress: {
          ...next.dailyProgress,
          quests: (next.dailyProgress.quests ?? 0) + 1,
        },
      };
      // Automatically suggest next main quest as tracked if available
      const nextMain = QUESTS.find(
        (q) => q.prereqQuestId === questId && !next.quests[q.id]
      );
      if (nextMain) {
        next.trackedQuestId = null;
        pushToast(`New main quest available from ${NPCS.find((n) => n.id === nextMain.giverId)?.name}!`, 'info');
      }
      return next;
    }, true);
    const ownerId = activeCharRef.current?.id;
    if (ownerId) {
      updateEconomy((ep) => ({
        ...ep,
        guild: addGuildProgress(ep.guild, ownerId, { quests: 1, xp: 35 }),
      }));
    }
  };

  const handleSwitchClass = (classId: ClassId) => {
    soundEngine.sfxMagic();
    applyCharUpdate((prev) => {
      if (!prev.unlockedClasses.includes(classId)) return prev;
      const cls = CLASSES[classId];
      pushToast(`Switched class to ${cls.name}`, 'info');
      return { ...prev, classId };
    }, true);
  };

  const handleUnlockMount = (mountId: MountId) => {
    const def = MOUNTS[mountId];
    if (!def) return;
    applyCharUpdate((prev) => {
      if (prev.level < def.levelReq) {
        pushToast(`Requires Level ${def.levelReq} to unlock mounts`, 'warn');
        return prev;
      }
      if (prev.unlockedMounts.includes(mountId)) {
        return { ...prev, activeMountId: mountId };
      }
      if (prev.gold < def.costGold) {
        pushToast(`Need ${def.costGold}g to unlock ${def.name}`, 'warn');
        return prev;
      }
      soundEngine.sfxLevelUp();
      pushToast(`Unlocked ${def.name}! Equipped (press Z outdoors)`, 'loot');
      return {
        ...prev,
        gold: prev.gold - def.costGold,
        unlockedMounts: [...prev.unlockedMounts, mountId],
        activeMountId: mountId,
      };
    }, true);
  };

  const handleSelectMount = (mountId: MountId) => {
    const def = MOUNTS[mountId];
    if (!def) return;
    soundEngine.sfxUi();
    applyCharUpdate((prev) => {
      if (!prev.unlockedMounts.includes(mountId)) return prev;
      pushToast(`Active mount set to ${def.name}`, 'info');
      return { ...prev, activeMountId: mountId };
    }, true);
  };

  const handleClaimAchievement = (achId: string) => {
    const def = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!def) return;
    soundEngine.sfxLevelUp();
    applyCharUpdate((prev) => {
      if (prev.claimedAchievements.includes(achId)) return prev;
      const g = grantXpAndGold(prev, def.rewardXp, def.rewardGold);
      const titles = new Set(g.unlockedTitles);
      if (def.rewardTitleId) titles.add(def.rewardTitleId);
      pushToast(`Achievement Claimed: ${def.title}`, 'loot');
      return { ...g, unlockedTitles: Array.from(titles), claimedAchievements: [...g.claimedAchievements, achId] };
    }, true);
  };

  const handleClaimDaily = (dailyId: string) => {
    const def = DAILY_CHALLENGES.find((d) => d.id === dailyId);
    if (!def) return;
    soundEngine.sfxLevelUp();
    applyCharUpdate((prev) => {
      if (prev.dailyClaimed.includes(dailyId)) return prev;
      let g = grantXpAndGold(prev, def.rewardXp, def.rewardGold);
      let inv = g.inventory;
      if (def.rewardItemId) inv = addItemsToInventory(inv, def.rewardItemId, 1);
      pushToast(`Daily Reward Claimed: ${def.title}`, 'loot');
      return { ...g, inventory: inv, dailyClaimed: [...g.dailyClaimed, dailyId] };
    }, true);
  };

  const handleExportSave = () => {
    if (!activeChar) return;
    const blob = new Blob([exportSaveJson(activeChar)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valenreach-${activeChar.name.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported character save JSON', 'info');
  };

  const handleImportSave = (raw: string) => {
    const imported = importSaveJson(raw);
    if (!imported) {
      pushToast('Invalid save file', 'warn');
      return;
    }
    setCharacters(upsertCharacter(imported));
    startPlayingCharacter(imported);
    pushToast(`Imported ${imported.name}!`, 'loot');
  };

  const handleCreateGuild = (
    name: string,
    tag: string,
    emblem: GuildData['emblem'],
    color: string,
    motto: string
  ) => {
    if (!activeChar) return;
    const g = createGuild(activeChar, name, tag, emblem, color, motto);
    soundEngine.sfxLevelUp();
    pushToast(`Founded Guild: ${g.name} [${g.tag}]`, 'loot');
    updateEconomy((ep) => ({ ...ep, guild: g }));
  };

  const handleGuildChat = (text: string) => {
    if (!activeChar || !economy.guild) return;
    const rank = economy.guild.members.find((m) => m.id === activeChar.id)?.rank ?? 'Leader';
    updateEconomy((ep) => {
      if (!ep.guild) return ep;
      return {
        ...ep,
        guild: {
          ...ep.guild,
          chat: [
            ...ep.guild.chat.slice(-40),
            { id: makeUid('gc'), sender: activeChar.name, rank, text: text.trim().slice(0, 140), timestamp: Date.now() },
          ],
        },
      };
    });
  };

  const handleClaimGuildPerk = (perkId: string) => {
    const perk = GUILD_PERKS.find((p) => p.id === perkId);
    if (!perk || !economy.guild || economy.guild.claimedPerks.includes(perkId)) return;
    if (economy.guild[perk.metric] < perk.goal) return;
    soundEngine.sfxLevelUp();
    pushToast(`Guild Perk Claimed: ${perk.title} (+${perk.rewardGold}g)`, 'loot');
    updateEconomy((ep) =>
      ep.guild
        ? { ...ep, guild: { ...ep.guild, claimedPerks: [...ep.guild.claimedPerks, perkId] } }
        : ep
    );
    applyCharUpdate((prev) => {
      const titles = new Set(prev.unlockedTitles);
      if (perk.rewardTitleId) titles.add(perk.rewardTitleId);
      return {
        ...prev,
        gold: prev.gold + perk.rewardGold,
        goldEarned: prev.goldEarned + perk.rewardGold,
        unlockedTitles: Array.from(titles),
      };
    }, true);
  };

  const handlePromoteGuildMember = (memberId: string, dir: 'up' | 'down') => {
    updateEconomy((ep) => {
      if (!ep.guild) return ep;
      return {
        ...ep,
        guild: {
          ...ep.guild,
          members: ep.guild.members.map((m) =>
            m.id === memberId && m.rank !== 'Leader' ? { ...m, rank: promoteGuildMember(m.rank, dir) } : m
          ),
        },
      };
    });
  };

  const handleListMarketItem = (uid: string, price: number): string | null => {
    const ch = activeCharRef.current;
    if (!ch) return 'No active character.';
    const res = validateAndCreateListing(ch, uid, price);
    if (!res.ok) return res.error;
    soundEngine.sfxUi();
    applyCharUpdate((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((it) => it.uid !== uid),
    }), true);
    updateEconomy((ep) => ({
      ...ep,
      listings: [res.listing, ...ep.listings],
      tradeHistory: [
        { id: makeUid('th'), text: `Listed ${ITEMS[res.listing.item.itemId]?.name ?? res.listing.item.itemId}`, gold: res.listing.priceGold, at: Date.now() },
        ...ep.tradeHistory,
      ].slice(0, 25),
    }));
    pushToast(`Listed item for ${res.listing.priceGold}g`, 'loot');
    return null;
  };

  const handleBuyMarketListing = (listingId: string) => {
    const ch = activeCharRef.current;
    const lst = economy.listings.find((l) => l.id === listingId);
    if (!ch || !lst) return;
    if (lst.sellerId === ch.id) return;
    if (ch.gold < lst.priceGold) {
      pushToast('Not enough gold.', 'warn');
      return;
    }
    soundEngine.sfxLoot();
    const defName = ITEMS[lst.item.itemId]?.name ?? lst.item.itemId;
    applyCharUpdate((prev) => ({
      ...prev,
      gold: prev.gold - lst.priceGold,
      inventory: addItemsToInventory(prev.inventory, lst.item.itemId, lst.item.qty),
    }), true);
    updateEconomy((ep) => ({
      ...ep,
      listings: ep.listings.filter((l) => l.id !== listingId),
      tradeHistory: [
        { id: makeUid('th'), text: `Bought ${defName}`, gold: lst.priceGold, at: Date.now() },
        ...ep.tradeHistory,
      ].slice(0, 25),
    }));
    pushToast(`Bought ${defName} for ${lst.priceGold}g`, 'loot');
  };

  const handleCancelMarketListing = (listingId: string) => {
    const ch = activeCharRef.current;
    const lst = economy.listings.find((l) => l.id === listingId);
    if (!ch || !lst || lst.sellerId !== ch.id) return;
    soundEngine.sfxUi();
    applyCharUpdate((prev) => ({
      ...prev,
      inventory: [...prev.inventory, { ...lst.item }],
    }), true);
    updateEconomy((ep) => ({
      ...ep,
      listings: ep.listings.filter((l) => l.id !== listingId),
    }));
    pushToast(`Cancelled listing: ${ITEMS[lst.item.itemId]?.name ?? lst.item.itemId}`, 'info');
  };

  const questMarkers = useMemo(() => {
    const out: Record<string, '!' | '?' | 'active' | null> = {};
    NPCS.forEach((n) => {
      out[n.id] = getQuestMarker(n.id);
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChar?.quests, getQuestMarker]);

  const questAreas = useMemo<QuestMapArea[]>(() => {
    const areas: QuestMapArea[] = [];
    if (hud.activeEvent && hud.sceneId === 'overworld') {
      areas.push({
        x: hud.activeEvent.x,
        z: hud.activeEvent.z,
        radius: 18,
        label: hud.activeEvent.title,
        kind: 'event',
      });
    }
    if (!activeChar || hud.sceneId !== 'overworld') return areas;

    const trackedId = activeChar.trackedQuestId;
    if (trackedId) {
      const qDef = QUESTS.find((q) => q.id === trackedId);
      const qProg = activeChar.quests[trackedId];
      if (qDef && qProg) {
        if (qProg.status === 'ready') {
          const npc = NPCS.find((n) => n.id === qDef.turnInId);
          if (npc) {
            areas.push({ x: npc.x, z: npc.z, radius: 10, label: `Turn in: ${npc.name}`, kind: 'turnin' });
          }
        } else if (qProg.status === 'active') {
          for (const obj of qDef.objectives) {
            if ((qProg.progress[obj.id] ?? 0) >= obj.required) continue;
            if (obj.kind === 'kill' || obj.kind === 'dummy') {
              const spawn = OVERWORLD_SPAWNS.find((s) => s.kind === obj.targetId);
              if (spawn) {
                areas.push({ x: spawn.x, z: spawn.z, radius: obj.kind === 'dummy' ? 9 : 16, label: obj.label, kind: 'objective' });
              } else if (obj.targetId === 'warden_vael' || obj.targetId === 'hollow_king') {
                const d = DUNGEONS.hollow_crypt;
                areas.push({ x: d.portalX, z: d.portalZ, radius: 14, label: 'Hollow Crypt', kind: 'objective' });
              } else if (obj.targetId === 'pyroclast') {
                const d = DUNGEONS.embercore;
                areas.push({ x: d.portalX, z: d.portalZ, radius: 14, label: 'Embercore Caldera', kind: 'objective' });
              } else if (obj.targetId === 'khemra') {
                const d = DUNGEONS.sunken_tomb;
                areas.push({ x: d.portalX, z: d.portalZ, radius: 14, label: 'Sunken Tomb', kind: 'objective' });
              }
            } else if (obj.kind === 'explore') {
              const zn = ZONES.find((z) => z.id === obj.targetId);
              if (zn) areas.push({ x: zn.x, z: zn.z, radius: 22, label: zn.name, kind: 'objective' });
            } else if (obj.kind === 'collect') {
              const node = GATHER_NODES.find((g) => g.itemId === obj.targetId);
              if (node) {
                areas.push({ x: node.x, z: node.z, radius: 14, label: obj.label, kind: 'objective' });
              } else if (obj.targetId === 'wolf_pelt') {
                const ws = OVERWORLD_SPAWNS.find((s) => s.kind === 'wolf');
                if (ws) areas.push({ x: ws.x, z: ws.z, radius: 18, label: obj.label, kind: 'objective' });
              }
            } else if (obj.kind === 'lore') {
              const unfound = LORE_MONUMENTS.find((l) => !activeChar.collectedLore.includes(l.id));
              if (unfound) areas.push({ x: unfound.x, z: unfound.z, radius: 12, label: 'Lore Monument', kind: 'objective' });
            }
          }
        }
      }
    }

    NPCS.forEach((n) => {
      const mk = questMarkers[n.id];
      if (mk === '?' && !areas.some((a) => a.kind === 'turnin' && Math.hypot(a.x - n.x, a.z - n.z) < 4)) {
        areas.push({ x: n.x, z: n.z, radius: 8, label: n.name, kind: 'turnin' });
      }
    });

    return areas;
  }, [activeChar, hud.activeEvent, hud.sceneId, questMarkers]);

  // Keep 3D world waypoint beacon synchronized with primary tracked objective or world event
  useEffect(() => {
    const primary =
      questAreas.find((a) => a.kind === 'objective') ??
      questAreas.find((a) => a.kind === 'turnin') ??
      questAreas.find((a) => a.kind === 'event') ??
      null;
    engineRef.current?.setQuestBeacon(hud.sceneId === 'overworld' ? primary : null);
  }, [questAreas, hud.sceneId]);

  const mapMarkers = useMemo(() => engineRef.current?.getMapMarkers() ?? [], [hud.playerX, hud.playerZ, hud.sceneId, hud.dungeonEnemiesLeft]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#120e0a]">
      {/* Isolated WebGL canvas mount — never re-created by React UI updates */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {screen === 'menu' && (
        <MainMenu
          characters={characters}
          showSelect={showSelect}
          testAccount={testAccount}
          mpConnected={mpConnected}
          mpStatusLabel={mpStatusLabel}
          onlinePlayers={onlinePlayers}
          maxPlayers={maxPlayers}
          defaultServerUrl={defaultServerUrl}
          onSignInTestAccount={(accountName, url) => {
            void (async () => {
              const res = await loginTestAccount(url, accountName);
              const resolvedUrl = res.wsUrl ?? url;
              const acc: TestAccount = {
                accountName: res.account,
                serverUrl: resolvedUrl,
                sessionToken: res.sessionToken,
                expiresAt: res.expiresAt,
                signedInAt: Date.now(),
              };
              setTestAccount(acc);
              saveTestAccount(acc);
              setServerUrl(resolvedUrl);
              if (resolvedUrl) {
                void networkAdapter.connect(
                  resolvedUrl,
                  activeChar ? buildLocalSnapshot(activeChar) : undefined,
                  res.sessionToken
                );
              } else {
                networkAdapter.disconnect();
              }
              if (res.offlineFallback && url) {
                pushToast(`Signed in as ${res.account} (local mode — ${res.error ?? 'server offline'})`, 'warn');
              } else {
                pushToast(`Signed in as ${res.account}${res.sessionToken ? ' (Realm Verified)' : ''}`, 'info');
              }
            })();
          }}
          onSignOutTestAccount={() => {
            setTestAccount(null);
            saveTestAccount(null);
            networkAdapter.disconnect();
            engineRef.current?.clearRemotePlayers();
            pushToast('Signed out of test account', 'info');
          }}
          onContinue={(ch) => {
            startPlayingCharacter(ch);
            if (serverUrl) {
              void networkAdapter.connect(serverUrl, buildLocalSnapshot(ch), testAccount?.sessionToken);
            }
          }}
          onNewCharacter={() => {
            soundEngine.unlock();
            soundEngine.sfxUi();
            setScreen('creator');
            engineRef.current?.enterCreator(draftApp, draftClass);
          }}
          onToggleSelect={setShowSelect}
          onDeleteCharacter={(id) => setCharacters(deleteCharacter(id))}
          onOpenSettings={() => setShowMenuSettings(true)}
        />
      )}

      {screen === 'menu' && showMenuSettings && (
        <GameModals
          panel="menu"
          npcId={null}
          character={activeChar ?? characters[0] ?? createNewCharacter('Guest', 'warrior', draftApp)}
          settings={settings}
          sceneId="overworld"
          playerX={0}
          playerZ={0}
          playerYaw={0}
          mapMarkers={[]}
          questMarkers={{}}
          questAreas={[]}
          activeEvent={null}
          economy={economy}
          mpConnected={mpConnected}
          mpStatusLabel={mpStatusLabel}
          onlinePlayers={onlinePlayers}
          maxPlayers={maxPlayers}
          remotePlayers={remotePlayers}
          partyMembers={partyMembers}
          pendingInvite={pendingInvite}
          liveChat={liveChat}
          serverUrl={serverUrl}
          onConnectServer={(url) => {
            setServerUrl(url);
            void networkAdapter.connect(
              url,
              activeChar ? buildLocalSnapshot(activeChar) : undefined,
              testAccount?.sessionToken
            );
          }}
          onDisconnectServer={() => {
            networkAdapter.disconnect();
            engineRef.current?.clearRemotePlayers();
          }}
          onSendChat={() => {}}
          onInviteParty={() => {}}
          onAcceptPartyInvite={() => {}}
          onDeclinePartyInvite={() => setPendingInvite(null)}
          onLeaveParty={() => {}}
          onClose={() => setShowMenuSettings(false)}
          onEquipItem={() => {}}
          onUseItem={() => {}}
          onSellItem={() => {}}
          onBuyItem={() => {}}
          onCraftRecipe={() => {}}
          onUpgradeEquipped={() => {}}
          onAppearanceChange={() => {}}
          onSelectTitle={() => {}}
          onAcceptQuest={() => {}}
          onTurnInQuest={() => {}}
          onTrackQuest={() => {}}
          onSwitchClass={() => {}}
          mounted={false}
          onUnlockMount={() => {}}
          onSelectMount={() => {}}
          onToggleMount={() => {}}
          onFastTravel={() => {}}
          onEnterDungeon={() => {}}
          onTriggerEvent={() => {}}
          onTeleportEvent={() => {}}
          onCreateGuild={() => {}}
          onGuildChat={() => {}}
          onClaimGuildPerk={() => {}}
          onPromoteGuildMember={() => {}}
          onListMarketItem={() => null}
          onBuyMarketListing={() => {}}
          onCancelMarketListing={() => {}}
          onClaimAchievement={() => {}}
          onClaimDaily={() => {}}
          onSettingsChange={setSettings}
          onSaveNow={() => {}}
          onExportSave={() => {}}
          onImportSave={handleImportSave}
          onReturnToMenu={() => setShowMenuSettings(false)}
        />
      )}

      {screen === 'creator' && (
        <CharacterCreator
          name={draftName}
          classId={draftClass}
          appearance={draftApp}
          onNameChange={setDraftName}
          onClassChange={setDraftClass}
          onAppearanceChange={setDraftApp}
          onRotate={(rad) => engineRef.current?.rotateCreator(rad)}
          onBack={() => {
            setScreen('menu');
            engineRef.current?.setModeMenu();
          }}
          onCreate={handleCreateHero}
        />
      )}

      {screen === 'playing' && activeChar && (
        <>
          <GameHUD
            character={activeChar}
            hud={hud}
            settings={settings}
            damageNumbers={damageNumbers}
            toasts={toasts}
            zoneBanner={zoneBanner}
            mapMarkers={mapMarkers}
            questMarkers={questMarkers}
            questAreas={questAreas}
            onlinePlayers={onlinePlayers}
            maxPlayers={maxPlayers}
            mpConnected={mpConnected}
            onAttack={() => engineRef.current?.triggerBasicAttack()}
            onAbility={(idx) => engineRef.current?.triggerAbility(idx)}
            onBlock={() => engineRef.current?.triggerBlock()}
            onDodge={() => engineRef.current?.triggerDodge()}
            onJump={() => engineRef.current?.triggerJump()}
            onToggleMount={() => engineRef.current?.toggleMount()}
            onCycleTarget={() => engineRef.current?.cycleTarget()}
            onInteract={() => engineRef.current?.triggerInteract()}
            onUsePotion={handleUseItem}
            onTeleportEvent={() => engineRef.current?.teleportToEvent()}
            onOpenPanel={(p) => {
              soundEngine.sfxUi();
              setPanel(p);
            }}
            onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
            onJoystickMove={(x, y) => engineRef.current?.setJoystick(x, y)}
          />

          {/* Opening Story Sequence Banner */}
          {showIntroBanner && panel === 'none' && (
            <div className="pointer-events-auto fixed bottom-24 left-1/2 z-20 w-[92vw] max-w-lg -translate-x-1/2 rounded-xl border border-[#e6be63]/70 bg-[#17120d]/95 p-4 shadow-2xl">
              <div className="font-display text-base font-bold text-[#ffe6a1]">Welcome to Oakhaven</div>
              <p className="mt-1 text-xs leading-relaxed text-[#e6dac0]">
                The Aether Fountain weakens as goblin raiders gather in Briarwood and shadows stir beneath the Ashen Ruins.
                Head west to strike a Training Dummy beside Master Aldric, or speak with Elder Rowan right ahead.
              </p>
              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => {
                    soundEngine.sfxUi();
                    setShowIntroBanner(false);
                  }}
                  className="rounded-md bg-[#c89636] px-4 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                >
                  Begin Adventure
                </button>
              </div>
            </div>
          )}

          <GameModals
            panel={panel}
            npcId={activeNpcId}
            character={activeChar}
            settings={settings}
            sceneId={hud.sceneId}
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            mapMarkers={mapMarkers}
            questMarkers={questMarkers}
            questAreas={questAreas}
            activeEvent={hud.activeEvent}
            economy={economy}
            mpConnected={mpConnected}
            mpStatusLabel={mpStatusLabel}
            onlinePlayers={onlinePlayers}
            maxPlayers={maxPlayers}
            remotePlayers={remotePlayers}
            partyMembers={partyMembers}
            pendingInvite={pendingInvite}
            liveChat={liveChat}
            serverUrl={serverUrl}
            onConnectServer={(url) => {
              setServerUrl(url);
              if (testAccount) {
                const updated = { ...testAccount, serverUrl: url };
                setTestAccount(updated);
                saveTestAccount(updated);
              }
              void networkAdapter.connect(url, buildLocalSnapshot(activeChar, hud), testAccount?.sessionToken);
            }}
            onDisconnectServer={() => {
              networkAdapter.disconnect();
              engineRef.current?.clearRemotePlayers();
            }}
            onSendChat={(channel, text) => {
              if (mpConnected) {
                networkAdapter.sendChat(channel, text);
              } else {
                setLiveChat((prev) => [
                  ...prev.slice(-49),
                  {
                    id: `msg_${Date.now()}`,
                    channel,
                    sender: `${activeChar.name} (Local)`,
                    text,
                    timestamp: Date.now(),
                  },
                ]);
              }
            }}
            onInviteParty={(pid) => {
              networkAdapter.inviteToParty(pid);
              pushToast('Party invite sent', 'info');
            }}
            onAcceptPartyInvite={(fromId) => {
              networkAdapter.acceptPartyInvite(fromId);
              setPendingInvite(null);
            }}
            onDeclinePartyInvite={() => setPendingInvite(null)}
            onLeaveParty={() => networkAdapter.leaveParty()}
            onClose={() => setPanel('none')}
            onEquipItem={handleEquipItem}
            onUseItem={handleUseItem}
            onSellItem={handleSellItem}
            onBuyItem={handleBuyItem}
            onCraftRecipe={handleCraftRecipe}
            onUpgradeEquipped={handleUpgradeEquipped}
            onAppearanceChange={(app) => applyCharUpdate((p) => ({ ...p, appearance: app }), true)}
            onSelectTitle={(titleId) => applyCharUpdate((p) => ({ ...p, activeTitleId: titleId }), true)}
            onAcceptQuest={handleAcceptQuest}
            onTurnInQuest={handleTurnInQuest}
            onTrackQuest={(qid) => applyCharUpdate((p) => ({ ...p, trackedQuestId: qid }), true)}
            onSwitchClass={handleSwitchClass}
            mounted={hud.mounted}
            onUnlockMount={handleUnlockMount}
            onSelectMount={handleSelectMount}
            onToggleMount={() => engineRef.current?.toggleMount()}
            onFastTravel={(zid) => engineRef.current?.teleportToZone(zid)}
            onEnterDungeon={(did) => engineRef.current?.enterDungeon(did)}
            onTriggerEvent={() => engineRef.current?.triggerWorldEvent()}
            onTeleportEvent={() => engineRef.current?.teleportToEvent()}
            onCreateGuild={handleCreateGuild}
            onGuildChat={handleGuildChat}
            onClaimGuildPerk={handleClaimGuildPerk}
            onPromoteGuildMember={handlePromoteGuildMember}
            onListMarketItem={handleListMarketItem}
            onBuyMarketListing={handleBuyMarketListing}
            onCancelMarketListing={handleCancelMarketListing}
            onClaimAchievement={handleClaimAchievement}
            onClaimDaily={handleClaimDaily}
            onSettingsChange={setSettings}
            onSaveNow={() => {
              if (activeChar) {
                setCharacters(upsertCharacter(activeChar));
                pushToast('Character saved!', 'info');
              }
            }}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
            onReturnToMenu={() => {
              if (activeChar) setCharacters(upsertCharacter(activeChar));
              setPanel('none');
              setScreen('menu');
              engineRef.current?.setModeMenu();
            }}
          />
        </>
      )}
    </div>
  );
}
