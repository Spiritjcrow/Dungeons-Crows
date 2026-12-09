import { CHAPTER_ONE_ORIGINS, CHAPTER_ONE_SCENES, CHAPTER_ONE_REWARDS } from '../data/chapterOneContent.js';

const clone = v => structuredClone(v);
const now = () => new Date().toISOString();

export const CHAPTER_ONE_ACTIONS = Object.freeze({
  COMPLETE_ORIGIN: 'complete_origin',
  REACH_BLACK_ROOK: 'reach_black_rook',
  ENTER_VAULTS: 'enter_vaults',
  DEFEAT_WARDEN: 'defeat_warden',
  STABILIZE_BELL: 'stabilize_bell',
  RETURN_TO_HUB: 'return_to_hub',
  CLOSE_CHAPTER: 'close_chapter'
});

function objective(id, text, done = false) { return { id, text, done }; }
function addUnique(array, item) { return array.some(x => x.id === item.id) ? array : [...array, item]; }

export function createChapterOneState({ playerId = 'player-1', playerName = 'Crow', archetype = 'Scavenger', originId = 'fortress_gates' } = {}) {
  const origin = CHAPTER_ONE_ORIGINS[originId] || CHAPTER_ONE_ORIGINS.fortress_gates;
  return {
    schema: 'dc-chapter/1',
    chapterId: 'chapter.01.bell-beneath-black-rook',
    chapterNumber: 1,
    title: 'The Bell Beneath Black Rook',
    playerId,
    playerName,
    archetype,
    originId: origin.id,
    sceneId: CHAPTER_ONE_SCENES.origin.id,
    status: 'active',
    checkpoint: 'checkpoint.origin',
    flags: {},
    objectives: [objective('origin_tutorial', `Survive your first omen at ${origin.name}.`)],
    inventory: [],
    rewards: [],
    log: [
      { type: 'chapter_start', text: `${playerName} begins at ${origin.name}.`, ts: now() },
      { type: 'selma', text: origin.selma, ts: now() }
    ]
  };
}

export function availableChapterActions(state) {
  switch (state.sceneId) {
    case 'origin': return [CHAPTER_ONE_ACTIONS.COMPLETE_ORIGIN];
    case 'black_rook_road': return [CHAPTER_ONE_ACTIONS.REACH_BLACK_ROOK];
    case 'vault_threshold': return [CHAPTER_ONE_ACTIONS.ENTER_VAULTS];
    case 'ossuary_guard': return [CHAPTER_ONE_ACTIONS.DEFEAT_WARDEN];
    case 'bell_chamber': return [CHAPTER_ONE_ACTIONS.STABILIZE_BELL];
    case 'return_hub': return [CHAPTER_ONE_ACTIONS.RETURN_TO_HUB];
    case 'complete': return [CHAPTER_ONE_ACTIONS.CLOSE_CHAPTER];
    default: return [];
  }
}

export function advanceChapterOne(inputState, action) {
  const state = clone(inputState);
  if (state.status !== 'active' && state.sceneId !== 'complete') return state;
  if (!availableChapterActions(state).includes(action)) return state;

  const push = (type, text) => state.log.push({ type, text, ts: now() });
  switch (action) {
    case CHAPTER_ONE_ACTIONS.COMPLETE_ORIGIN:
      state.objectives = [objective('follow_omen', 'Follow Selma’s omen toward Black Rook.')];
      state.sceneId = 'black_rook_road';
      state.checkpoint = 'checkpoint.black_rook_road';
      state.flags.originComplete = true;
      push('selma', 'Good. Now stop surviving the edges of the story and walk toward its teeth.');
      break;
    case CHAPTER_ONE_ACTIONS.REACH_BLACK_ROOK:
      state.objectives = [objective('reach_vaults', 'Find the sealed lower-vault entrance.')];
      state.sceneId = 'vault_threshold';
      state.checkpoint = 'checkpoint.vault_threshold';
      state.flags.keepReached = true;
      push('quest', 'The Bell Beneath Black Rook has begun.');
      break;
    case CHAPTER_ONE_ACTIONS.ENTER_VAULTS:
      state.objectives = [objective('defeat_warden', 'Defeat the Bell Warden and claim the Black Rook Crest.')];
      state.sceneId = 'ossuary_guard';
      state.checkpoint = 'checkpoint.ossuary_guard';
      state.flags.vaultsEntered = true;
      push('selma', 'Something below us is counting your footsteps. Be impolite and make it lose count.');
      break;
    case CHAPTER_ONE_ACTIONS.DEFEAT_WARDEN:
      state.inventory = addUnique(state.inventory, CHAPTER_ONE_REWARDS.black_rook_crest);
      state.rewards = addUnique(state.rewards, CHAPTER_ONE_REWARDS.black_rook_crest);
      state.objectives = [objective('stabilize_bell', 'Use the Black Rook Crest to reach and stabilize the buried bell.')];
      state.sceneId = 'bell_chamber';
      state.checkpoint = 'checkpoint.bell_chamber';
      state.flags.wardenDefeated = true;
      push('reward', 'Black Rook Crest acquired.');
      break;
    case CHAPTER_ONE_ACTIONS.STABILIZE_BELL:
      state.inventory = addUnique(state.inventory, CHAPTER_ONE_REWARDS.bellbound_shard);
      state.rewards = addUnique(state.rewards, CHAPTER_ONE_REWARDS.bellbound_shard);
      state.objectives = [objective('return_hub', 'Return to the surface before the vaults change again.')];
      state.sceneId = 'return_hub';
      state.checkpoint = 'checkpoint.return_hub';
      state.flags.bellStabilized = true;
      push('selma', 'The bell remembers your hand now. I would not call that comforting, but it is useful.');
      break;
    case CHAPTER_ONE_ACTIONS.RETURN_TO_HUB:
      state.inventory = addUnique(state.inventory, CHAPTER_ONE_REWARDS.rook_vault_cache);
      state.rewards = addUnique(state.rewards, CHAPTER_ONE_REWARDS.rook_vault_cache);
      state.objectives = [objective('chapter_complete', 'Speak with Selma and close Chapter One.', true)];
      state.sceneId = 'complete';
      state.checkpoint = 'checkpoint.chapter_one_complete';
      state.flags.returnedAlive = true;
      push('reward', 'Rook Vault Cache awarded.');
      break;
    case CHAPTER_ONE_ACTIONS.CLOSE_CHAPTER:
      state.status = 'complete';
      state.flags.chapterComplete = true;
      push('chapter_complete', 'Chapter One completed.');
      break;
  }
  return state;
}

export function chapterCompletionRatio(state) {
  const order = ['origin','black_rook_road','vault_threshold','ossuary_guard','bell_chamber','return_hub','complete'];
  const idx = Math.max(0, order.indexOf(state.sceneId));
  return state.status === 'complete' ? 1 : idx / (order.length - 1);
}
