<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconClose, IconSend, IconUser } from '@arco-design/web-vue/es/icon';
import assistantAvatar from '../assets/ai-assistant-avatar.svg';

import { AiApiError, chatWithModel } from '../modules/ai-model/api';

interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  key?: string;
  text?: string;
}

const { t } = useI18n({ useScope: 'global' });
const visible = ref(false);
const draft = ref('');
const panelRef = ref<HTMLElement | null>(null);
const launcherRef = ref<HTMLButtonElement | null>(null);
const messageListRef = ref<HTMLElement | null>(null);
const messages = ref<ChatMessage[]>([
  { id: 1, role: 'assistant', key: 'assistant.welcome' },
]);
let nextId = 2;
const sending = ref(false);
const history: { role: 'user' | 'assistant'; content: string }[] = [];

const POSITION_KEY = 'opendata-assistant-position-v1';
const viewport = ref({ width: window.innerWidth, height: window.innerHeight });
const position = ref<{ x: number; y: number } | null>(null);
const dragging = ref(false);
let gesture: { id: number; x: number; y: number; left: number; top: number } | undefined;
let suppressClickUntil = 0;
const margin = 16;
const launcherSize = 56;
const bounds = computed(() => ({
  x: Math.max(margin, viewport.value.width - launcherSize - margin),
  y: Math.max(margin, viewport.value.height - launcherSize - margin),
}));
const clamp = (value: number, max: number) => Math.max(margin, Math.min(max, value));
const launcherPosition = computed(() => {
  const offset = viewport.value.width <= 560 ? 16 : 24;
  return {
    x: clamp(position.value?.x ?? viewport.value.width - launcherSize - offset, bounds.value.x),
    y: clamp(position.value?.y ?? viewport.value.height - launcherSize - offset, bounds.value.y),
  };
});
const launcherStyle = computed(() => ({ left: `${launcherPosition.value.x}px`, top: `${launcherPosition.value.y}px` }));
const panelStyle = computed(() => {
  const { width, height } = viewport.value;
  const anchor = launcherPosition.value;
  const panelWidth = Math.min(420, Math.max(0, width - margin * 2));
  const above = Math.max(0, anchor.y - margin * 2);
  const below = Math.max(0, height - anchor.y - launcherSize - margin * 2);
  const openAbove = above >= Math.min(560, height - 120) || above >= below;
  const room = openAbove ? above : below;
  const panelHeight = Math.min(560, Math.max(0, height - margin * 2), room >= 180 ? room : height - margin * 2);
  const top = openAbove ? anchor.y - margin - panelHeight : anchor.y + launcherSize + margin;
  return {
    left: `${clamp(anchor.x + launcherSize - panelWidth, Math.max(margin, width - margin - panelWidth))}px`,
    top: `${clamp(top, Math.max(margin, height - margin - panelHeight))}px`,
    width: `${panelWidth}px`, height: `${panelHeight}px`,
  };
});
function rememberPosition() {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify({
      x: (launcherPosition.value.x - margin) / Math.max(1, bounds.value.x - margin),
      y: (launcherPosition.value.y - margin) / Math.max(1, bounds.value.y - margin),
    }));
  } catch { /* Placement remains usable when browser storage is unavailable. */ }
}
function restorePosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(POSITION_KEY) ?? 'null');
    if (saved && typeof saved.x === 'number' && typeof saved.y === 'number' && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      position.value = { x: clamp(margin + saved.x * (bounds.value.x - margin), bounds.value.x), y: clamp(margin + saved.y * (bounds.value.y - margin), bounds.value.y) };
    }
  } catch { /* Invalid saved placement falls back to the default corner. */ }
}
function resizeViewport() {
  endDrag();
  viewport.value = { width: window.innerWidth, height: window.visualViewport?.height ?? window.innerHeight };
  if (position.value) restorePosition();
}
function startDrag(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || gesture) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, left: launcherPosition.value.x, top: launcherPosition.value.y };
  launcherRef.value?.setPointerCapture(event.pointerId);
}
function moveDrag(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
  if (!dragging.value && Math.hypot(dx, dy) < 6) return;
  dragging.value = true;
  position.value = { x: clamp(gesture.left + dx, bounds.value.x), y: clamp(gesture.top + dy, bounds.value.y) };
  event.preventDefault();
}
function endDrag(event?: PointerEvent) {
  if (!gesture || (event && gesture.id !== event.pointerId)) return;
  const id = gesture.id;
  gesture = undefined;
  if (dragging.value) {
    suppressClickUntil = performance.now() + 350;
    rememberPosition();
  }
  dragging.value = false;
  if (launcherRef.value?.hasPointerCapture(id)) launcherRef.value.releasePointerCapture(id);
}
function activateLauncher(event: MouseEvent) {
  if (event.detail !== 0 && performance.now() < suppressClickUntil) return;
  visible.value ? closeAssistant() : openAssistant();
}
function moveWithKeyboard(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Home') {
    event.preventDefault(); position.value = null;
    try { localStorage.removeItem(POSITION_KEY); } catch { /* Optional persistence. */ }
    return;
  }
  const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const step = event.shiftKey ? 40 : 16;
  position.value = { x: clamp(launcherPosition.value.x + direction[0] * step, bounds.value.x), y: clamp(launcherPosition.value.y + direction[1] * step, bounds.value.y) };
  rememberPosition();
}


function scrollToLatest() {
  nextTick(() => {
    if (messageListRef.value) messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
  });
}

function openAssistant() {
  visible.value = true;
  scrollToLatest();
  nextTick(() => panelRef.value?.querySelector('input')?.focus());
}

function closeAssistant(restoreFocus = true) {
  visible.value = false;
  if (restoreFocus) nextTick(() => launcherRef.value?.focus());
}

async function sendMessage() {
  const question = draft.value.trim();
  if (!question || sending.value) return;
  sending.value = true;
  messages.value.push({ id: nextId++, role: 'user', text: question });
  draft.value = '';
  scrollToLatest();
  const userMessage = { role: 'user' as const, content: question };
  try {
    const { reply } = await chatWithModel([...history.slice(-18), userMessage]);
    history.push(userMessage, { role: 'assistant', content: reply.slice(0, 16000) });
    if (history.length > 18) history.splice(0, history.length - 18);
    messages.value.push({ id: nextId++, role: 'assistant', text: reply });
  } catch (cause) {
    if (!draft.value) draft.value = question;
    const key = cause instanceof AiApiError && cause.code === 'AI_NOT_ENABLED'
      ? 'aiModel.errors.AI_NOT_ENABLED' : 'aiModel.chatFailed';
    messages.value.push({ id: nextId++, role: 'assistant', key });
  } finally {
    sending.value = false;
    scrollToLatest();
  }
}

function onOutsideClick(event: PointerEvent) {
  const target = event.target;
  if (!visible.value || !(target instanceof Node)) return;
  if (!panelRef.value?.contains(target) && !launcherRef.value?.contains(target)) closeAssistant(false);
}

function onEscape(event: KeyboardEvent) {
  if (visible.value && event.key === 'Escape') closeAssistant();
}

onMounted(() => {
  restorePosition();
  window.addEventListener('resize', resizeViewport);
  window.visualViewport?.addEventListener('resize', resizeViewport);
  document.addEventListener('pointerdown', onOutsideClick);
  document.addEventListener('keydown', onEscape);
});
onBeforeUnmount(() => {
  endDrag();
  window.removeEventListener('resize', resizeViewport);
  window.visualViewport?.removeEventListener('resize', resizeViewport);
  document.removeEventListener('pointerdown', onOutsideClick);
  document.removeEventListener('keydown', onEscape);
});
</script>

<template>
  <div class="assistant-root">
    <section v-if="visible" id="assistant-panel" ref="panelRef" class="assistant-panel" :style="panelStyle" role="dialog" :aria-label="t('assistant.title')" aria-modal="false">
      <header class="assistant-header">
        <img class="assistant-header-avatar" :src="assistantAvatar" alt="" />
        <h2>{{ t('assistant.title') }}</h2>
        <button class="assistant-close" type="button" :aria-label="t('assistant.close')" @click="closeAssistant()"><IconClose :size="18" /></button>
      </header>
      <div ref="messageListRef" class="assistant-messages" role="log" aria-live="polite" aria-relevant="additions">
        <div v-for="message in messages" :key="message.id" class="assistant-message" :class="`assistant-message--${message.role}`">
          <span class="assistant-message-avatar" aria-hidden="true">
            <img v-if="message.role === 'assistant'" class="assistant-message-avatar-image" :src="assistantAvatar" alt="" />
            <IconUser v-else :size="16" />
          </span>
          <p>{{ message.key ? t(message.key) : message.text }}</p>
        </div>
      </div>
      <form class="assistant-compose" @submit.prevent="sendMessage">
        <a-input v-model="draft" :placeholder="t('assistant.placeholder')" :aria-label="t('assistant.placeholder')" :max-length="500" />
        <button class="assistant-send" type="submit" :disabled="sending || !draft.trim()" :aria-busy="sending" :aria-label="t('assistant.send')" :title="t('assistant.send')"><IconSend :size="19" /></button>
      </form>
    </section>
    <button ref="launcherRef" class="assistant-launcher" :class="{ 'assistant-launcher--dragging': dragging }" :style="launcherStyle" type="button" :aria-label="t('assistant.open')" :title="`${t('assistant.open')} · ${t('assistant.moveHint')}`" :aria-description="t('assistant.moveHint')" aria-haspopup="dialog" :aria-expanded="visible" aria-controls="assistant-panel" @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag" @lostpointercapture="endDrag" @keydown="moveWithKeyboard" @click="activateLauncher" @dragstart.prevent>
      <img class="assistant-launcher-image" :draggable="false" :src="assistantAvatar" alt="" />
    </button>
  </div>
</template>

<style scoped>
/* 全局悬浮层：高于产品壳（header 20 / sidebar 10），低于 Arco 模态与弹层。 */
.assistant-root { position: relative; z-index: 900; }
/* 2026-11-09 用户裁决：入口只用换色后的机器人头像，不保留天枢的 48px 圆形主色按钮。 */
.assistant-launcher {
  position: fixed; z-index: 2; touch-action: none; user-select: none;
  display: grid; place-items: center; width: 56px; height: 56px;
  padding: 0; border: 0; border-radius: 50%; background: transparent; cursor: grab;
  transition: transform 180ms ease, filter 180ms ease;
}
.assistant-launcher-image { display: block; width: 100%; height: 100%; object-fit: contain; }
.assistant-launcher:hover, .assistant-launcher:focus-visible {
  transform: scale(1.06);
  filter: drop-shadow(0 0 10px var(--app-accent)) drop-shadow(var(--app-assistant-shadow));
}
.assistant-launcher:focus-visible { outline: 2px solid rgb(var(--primary-6)); outline-offset: 3px; }
.assistant-launcher:active { transform: scale(1); }
.assistant-launcher--dragging { cursor: grabbing; transition: none; }
.assistant-launcher--dragging:hover { transform: none; }
/* 保留 420×560 的首选面板尺寸；位置及可用高度随入口和视口计算。 */
.assistant-panel {
  position: fixed; z-index: 1;
  display: flex; flex-direction: column; width: min(420px, calc(100vw - 32px));
  height: min(560px, calc(100dvh - 120px)); min-height: 0;
  overflow: hidden; border-radius: 8px; color: var(--color-text-1);
  background: var(--color-bg-popup); box-shadow: var(--app-assistant-panel-shadow);
}
.assistant-header { display: flex; align-items: center; gap: 8px; flex: none; min-height: 52px; padding: 0 16px; border-bottom: 1px solid var(--color-border-2); }
.assistant-header-avatar { flex: none; width: 28px; height: 28px; object-fit: contain; }
.assistant-header h2 { margin: 0; font-size: 18px; font-weight: 600; }
.assistant-close { display: grid; place-items: center; width: 28px; height: 28px; margin-left: auto; border: 0; border-radius: 4px; color: var(--color-text-2); background: transparent; cursor: pointer; }
.assistant-close:hover { background: var(--color-fill-2); }
.assistant-close:focus-visible, .assistant-send:focus-visible { outline: 2px solid rgb(var(--primary-6)); outline-offset: 2px; }
.assistant-messages { flex: 1; min-height: 0; padding: 16px; overflow-y: auto; overscroll-behavior: contain; }
.assistant-message { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 12px; }
.assistant-message--user { flex-direction: row-reverse; }
.assistant-message-avatar { display: grid; place-items: center; flex: none; width: 28px; height: 28px; border-radius: 50%; overflow: hidden; background: var(--color-fill-2); }
.assistant-message-avatar-image { display: block; width: 100%; height: 100%; object-fit: contain; }
.assistant-message--user .assistant-message-avatar { color: var(--color-text-2); background: var(--color-fill-3); }
.assistant-message p { max-width: 300px; margin: 0; padding: 10px 12px; border-radius: 4px; background: var(--color-fill-2); font-size: 13px; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.assistant-message--user p { color: var(--color-white); background: rgb(var(--primary-6)); }
.assistant-compose { display: flex; gap: 8px; flex: none; padding: 12px 16px 16px; }
.assistant-compose :deep(.arco-input-wrapper) { flex: 1; min-width: 0; background: var(--color-fill-2); }
.assistant-send { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border: 0; border-radius: 4px; color: var(--color-white); background: rgb(var(--primary-6)); cursor: pointer; }
.assistant-send:disabled { opacity: .5; cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) {
  .assistant-launcher { transition: none; }
}
</style>
