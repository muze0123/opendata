<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Message } from '@arco-design/web-vue';
import { useI18n } from 'vue-i18n';
import { IconApps, IconDown, IconFullscreen, IconFullscreenExit } from '@arco-design/web-vue/es/icon';
import { overviewApps, type OverviewApp } from '../data/overview';
import reportPlaceholder from '../assets/report-placeholder.png';

const { t } = useI18n({ useScope: 'global' });
const appName = (app: OverviewApp) => t(`overview.apps.${app.icon}.name`);
const reportElement = ref<HTMLElement | null>(null);
const fullScreen = ref(false);
const overlayFullScreen = ref(false);
const groupsOpen = ref({ mine: true, more: true });
const appPanelCollapsed = ref(false);
const activateDeniedVisible = ref(false);
const appStatuses = ref<Record<string, 'active' | 'inactive'>>(Object.fromEntries(overviewApps.map((app) => [app.id, app.initialStatus])));

async function toggleFullScreen() {
  if (overlayFullScreen.value) { overlayFullScreen.value = false; fullScreen.value = false; return; }
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      await reportElement.value?.requestFullscreen();
      if (document.fullscreenElement !== reportElement.value) {
        overlayFullScreen.value = true;
        fullScreen.value = true;
      }
    }
  } catch { overlayFullScreen.value = true; fullScreen.value = true; }
}
function syncFullScreen() {
  if (document.fullscreenElement === reportElement.value) overlayFullScreen.value = false;
  fullScreen.value = overlayFullScreen.value || document.fullscreenElement === reportElement.value;
}
function handleEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  if (overlayFullScreen.value) {
    overlayFullScreen.value = false;
    fullScreen.value = false;
  } else if (document.fullscreenElement === reportElement.value) {
    void document.exitFullscreen();
  }
}
document.addEventListener('fullscreenchange', syncFullScreen);
document.addEventListener('keydown', handleEscape);
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullScreen);
  document.removeEventListener('keydown', handleEscape);
});

function activateApp() {
  activateDeniedVisible.value = true;
}
function launchApp(id: string) {
  const app = overviewApps.find((item) => item.id === id);
  if (!app?.url) {
    Message.warning(t('overview.launchUnavailable'));
    return;
  }
  const opened = window.open(app.url, '_blank');
  if (opened) opened.opener = null;
  else Message.error(t('overview.popupBlocked'));
}
</script>

<template>
  <main class="overview-page">
    <div class="overview-layout" :class="{ 'apps-collapsed': appPanelCollapsed }">
      <section
        ref="reportElement"
        class="overview-report"
        :class="{ 'report-overlay': overlayFullScreen }"
        :aria-label="t('overview.reportRegion')"
      >
        <div class="report-toolbar">
          <div class="toolbar-actions">
            <a-button class="fullscreen-button" @click="toggleFullScreen"
              ><template #icon
                ><IconFullscreenExit v-if="fullScreen" /><IconFullscreen
                  v-else /></template
              >{{ t(fullScreen ? 'overview.exitFullscreen' : 'overview.fullscreen') }}</a-button
            >
            <button
              v-if="appPanelCollapsed"
              class="apps-toggle-btn"
              type="button"
              :aria-label="t('overview.expandApps')"
              @click="appPanelCollapsed = false"
            >
              <svg class="apps-toggle-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                <g transform="translate(16,0) scale(-1,1)">
                  <path fill="#666666" d="M2.9356 2.60229L1.9928 3.5451L4.11412 5.66642L1.9928 7.78775L2.9356 8.73055L5.99974 5.66642L2.9356 2.60229ZM13.9998 13.3331V11.9997H1.99974V13.3331H13.9998ZM13.9998 8.66641V7.33308H7.99976V8.66641H13.9998ZM13.9998 3.99975V2.66642H7.99976V3.99975H13.9998Z" />
                </g>
              </svg>
            </button>
          </div>
        </div>
        <div class="overview-panel report-placeholder">
          <img
            :src="reportPlaceholder"
            :alt="t('overview.reportPlaceholder')"
            width="800"
            height="440"
          />
        </div>
      </section>
      <aside class="overview-sidebar" :aria-label="t('overview.sidebar')">
        <section
          class="overview-panel apps-panel"
          :class="{ 'is-collapsed': appPanelCollapsed }"
          aria-labelledby="apps-heading"
        >
          <div class="apps-panel-content">
            <div class="sidebar-heading">
              <h2 id="apps-heading">{{ t('overview.appsTitle') }}</h2>
              <button
                class="apps-collapse-btn"
                type="button"
                :aria-expanded="!appPanelCollapsed"
                :aria-label="t('overview.collapseApps')"
                @click="appPanelCollapsed = !appPanelCollapsed"
              >
                <svg class="apps-toggle-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                  <path fill="#666666" d="M2.9356 2.60229L1.9928 3.5451L4.11412 5.66642L1.9928 7.78775L2.9356 8.73055L5.99974 5.66642L2.9356 2.60229ZM13.9998 13.3331V11.9997H1.99974V13.3331H13.9998ZM13.9998 8.66641V7.33308H7.99976V8.66641H13.9998ZM13.9998 3.99975V2.66642H7.99976V3.99975H13.9998Z" />
                </svg>
              </button>
            </div>
            <div
              v-for="group in (['mine', 'more'] as const).filter((group) => overviewApps.some((app) => app.group === group))"
              :key="group"
              class="app-group"
            >
              <button
                class="group-toggle"
                type="button"
                :aria-expanded="groupsOpen[group]"
                @click="groupsOpen[group] = !groupsOpen[group]"
              >
                <IconDown
                  class="group-chevron"
                  :class="{ collapsed: !groupsOpen[group] }"
                  aria-hidden="true"
                />{{ t(group === 'mine' ? 'overview.mine' : 'overview.moreApps') }}
              </button>
              <div v-if="groupsOpen[group]" class="app-list">
                <article
                  v-for="app in overviewApps.filter(
                    (item) => item.group === group
                  )"
                  :key="app.id"
                  class="app-item"
                >
                  <span class="app-icon" aria-hidden="true">
                    <IconApps :size="36" />
                  </span>
                  <div class="app-copy">
                    <div class="app-name" :title="appName(app)">
                      {{ appName(app) }}
                      <span v-if="app.new" class="new-label">NEW</span>
                    </div>
                    <span class="app-description">{{ t(`overview.apps.${app.icon}.description`) }}</span>
                  </div>
                  <a-button
                    v-if="appStatuses[app.id] === 'active'"
                    type="outline"
                    size="small"
                    :aria-label="t('overview.startApp', { app: appName(app) })"
                    @click="launchApp(app.id)"
                    >{{ t('overview.start') }}</a-button
                  ><a-button
                    v-else
                    type="primary"
                    size="small"
                    :aria-label="t('overview.activateApp', { app: appName(app) })"
                    @click="activateApp"
                    >{{ t('overview.activate') }}</a-button
                  >
                </article>
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>
  </main>

  <a-modal
    v-model:visible="activateDeniedVisible"
    modal-class="app-secondary-confirmation"
    :title="t('overview.activateDeniedTitle')"
    :ok-text="t('overview.gotIt')"
    :hide-cancel="true"
    :width="'min(480px, calc(100vw - 32px))'"
    :modal-style="{ maxWidth: 'calc(100vw - 32px)' }"
    @ok="activateDeniedVisible = false"
  >
    <p class="activate-denied-content">{{ t('overview.activateDeniedContent') }}</p>
  </a-modal>
</template>

<style scoped>
.overview-page {
  min-height: calc(100dvh - 88px);
  padding: 0;
  background: var(--mt-fill-1);
}
.overview-layout {
  max-width: 1920px;
  margin: 0 auto;
  display: flex;
  align-items: flex-start;
  gap: 16px;
}
.overview-report {
  flex: 1 1 0;
  min-width: 0;
  display: grid;
  gap: 12px;
}
.overview-sidebar {
  --app-sidebar-w: 380px;
  flex: 0 0 var(--app-sidebar-w);
  width: var(--app-sidebar-w);
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    flex-basis 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.overview-layout.apps-collapsed .overview-sidebar {
  flex-basis: 0;
  width: 0;
  min-width: 0;
  overflow: hidden;
}
.overview-layout.apps-collapsed {
  gap: 0;
}
.overview-panel {
  min-width: 0;
  background: var(--app-surface);
  border-radius: 4px;
}
.report-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
}
.fullscreen-button {
  background: var(--app-surface);
}
.report-placeholder {
  display: grid;
  place-items: center;
  min-height: 360px;
  padding: 24px;
}
.report-placeholder img {
  display: block;
  width: min(100%, 640px);
  height: auto;
}
.sidebar-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.sidebar-heading h2 {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
}
.sidebar-heading a {
  display: inline-flex;
  align-items: center;
  color: var(--color-text-2);
  font-size: 14px;
  text-decoration: none;
}
.sidebar-heading a:hover {
  color: var(--app-accent);
}
.apps-panel {
  padding: 16px;
  position: relative;
  overflow: hidden;
}
.apps-panel.is-collapsed {
  padding: 0;
}
.apps-toggle-btn,
.apps-collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--border-radius-small);
  background: transparent;
  color: var(--color-text-2);
  font-size: 16px;
  cursor: pointer;
}
.apps-toggle-btn:hover,
.apps-collapse-btn:hover {
  background: var(--color-fill-2);
  color: var(--app-accent);
}
.apps-toggle-btn:focus-visible,
.apps-collapse-btn:focus-visible {
  outline: 2px solid var(--app-accent);
  outline-offset: 2px;
}
.apps-panel-content {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.25s ease;
}
.apps-panel.is-collapsed .apps-panel-content {
  transform: translateX(var(--app-sidebar-w));
  opacity: 0;
  pointer-events: none;
}
.apps-toggle-icon {
  display: block;
}
.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.notice-list,
.app-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.notice-item,
.app-item {
  border-radius: 4px;
}
.app-group + .app-group {
  margin-top: 16px;
}
.group-toggle {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-bottom: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text-1);
  font: inherit;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  text-align: left;
  cursor: pointer;
}
.group-chevron {
  flex: none;
  color: var(--color-text-2);
  transition: transform 0.15s ease;
}
.group-chevron.collapsed {
  transform: rotate(-90deg);
}
.app-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 64px;
  padding: 10px 12px;
}
.app-icon {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 4px;
}
.app-icon img {
  display: block;
  width: 36px;
  height: 36px;
}
.app-copy {
  flex: 1;
  min-width: 0;
}
.app-name {
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.new-label {
  display: inline-block;
  padding: 0 3px;
  background: var(--app-color-warning);
  color: white;
  font-size: 10px;
  line-height: 14px;
  vertical-align: middle;
}
.app-description {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text-3);
  font-size: 12px;
  line-height: 20px;
}
.app-item .arco-btn {
  flex: none;
}
.overview-report:fullscreen {
  display: block;
  padding: 16px;
  overflow: auto;
  background: var(--mt-fill-1);
}
.overview-report:fullscreen > * + * {
  margin-top: 16px;
}
.report-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: block;
  padding: 16px;
  overflow: auto;
  background: var(--mt-fill-1);
}
.report-overlay > * + * {
  margin-top: 16px;
}

@media (prefers-reduced-motion: reduce) {
  .overview-sidebar,
  .apps-panel-content {
    transition: none;
  }
}
@media (max-width: 1500px) {
  .overview-sidebar {
    --app-sidebar-w: 320px;
  }
}
@media (max-width: 1180px) {
  .overview-layout {
    flex-direction: column;
    align-items: stretch;
  }
  .overview-sidebar {
    flex: 1 1 auto;
    width: auto;
    --app-sidebar-w: 100%;
  }
  .overview-layout.apps-collapsed .overview-sidebar {
    flex: 1 1 auto;
    width: 0;
    overflow: hidden;
  }
  .apps-collapse-btn {
    display: none;
  }
  .apps-panel.is-collapsed {
    padding: 16px;
  }
  .apps-panel.is-collapsed .apps-panel-content {
    transform: none;
    opacity: 1;
    pointer-events: auto;
  }
}
@media (max-width: 760px) {
  .report-placeholder {
    min-height: 220px;
    padding: 16px;
  }
}
</style>
