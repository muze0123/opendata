<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconCheck, IconLanguage, IconLock, IconUser } from '@arco-design/web-vue/es/icon';
import opendataLogo from '../../../assets/opendata-logo.svg';
import { useLocaleStore } from '../../../app/stores/locale';
import { useAuthStore } from '../stores/auth';
import ForgotPasswordForm from '../components/ForgotPasswordForm.vue';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const localeStore = useLocaleStore();
const languageOpen = ref(false);

// 登录面板内的视图切换：'login' 登录，'forgot' 忘记密码（同面板切换，非独立子页面）
const view = ref<'login' | 'forgot'>('login');

// 图形验证码（本地模拟）：生成 4 位易辨识字符，排除 0/O/1/I/L 等易混字符
const CAPTCHA_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
const captchaInput = ref('');
const captchaCode = ref('');
function generateCaptcha() {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
  }
  captchaCode.value = code;
  captchaInput.value = '';
}
generateCaptcha();

const loading = ref(false);
const form = reactive({
  username: authStore.rememberedCredential?.username ?? '',
  password: authStore.rememberedCredential?.password ?? '',
  remember: !!authStore.rememberedCredential,
});

// 每个验证码字符的轻微旋转与蓝色深浅变化，模拟图形验证码的干扰效果
function captchaCharStyle(idx: number) {
  const angles = [-8, 6, -5, 9];
  const colors = ['rgb(var(--primary-6))', 'rgb(var(--primary-7))', 'rgb(var(--primary-6))', 'rgb(var(--primary-7))'];
  return {
    transform: `rotate(${angles[idx % angles.length]}deg)`,
    color: colors[idx % colors.length],
  };
}

// 登录页右上角语言切换：简体中文 / English，与顶栏外壳共用 localeStore 唯一真相来源
function selectLocale(value: unknown) {
  localeStore.setLocale(value);
}

async function handleSubmit() {
  if (loading.value) return;

  if (captchaInput.value.trim().toLowerCase() !== captchaCode.value.toLowerCase()) {
    Message.error(t('loginExtra.captchaError'));
    generateCaptcha();
    return;
  }
  loading.value = true;
  try {
    await authStore.login(form.username, form.password, form.remember);
    Message.success(t('login.success'));
    const requestedRedirect = typeof route.query.redirect === 'string'
      ? route.query.redirect
      : '/home';
    const redirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//')
      && router.resolve(requestedRedirect).matched.some((record) => record.meta.requiresAuth)
      ? requestedRedirect : '/home';
    await router.replace(redirect);
  } catch {
    Message.error(t('login.invalid'));
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <!-- Brand panel -->
    <section class="login-brand-panel" aria-label="OpenData">
      <header class="login-brand">
        <span class="login-brand-mark" aria-hidden="true"><img :src="opendataLogo" alt="" /></span>
        <span>{{ t('shell.appName') }}</span>
      </header>
      <div class="login-brand-content">
        <h2>{{ t('login.brandTitle') }}</h2>
        <p>{{ t('login.subtitle') }}</p>
      </div>
    </section>

    <!-- Login form -->
    <section class="login-form-panel">
      <!-- 登录区块右上角语言切换：简体中文 / English（hover 展开下拉） -->
      <a-dropdown v-model:popup-visible="languageOpen" trigger="hover" position="br" @select="selectLocale">
        <button class="login-lang-trigger" type="button" :aria-label="t('shell.languageSwitch')" @click="languageOpen = true">
          <IconLanguage :size="19" />
        </button>
        <template #content>
          <a-doption
            v-for="option in localeStore.options"
            :key="option.code"
            :value="option.code"
            :class="{ 'shell-option-selected': localeStore.locale === option.code }"
          >
            {{ t(option.labelKey) }}<IconCheck v-if="localeStore.locale === option.code" class="shell-option-check" />
          </a-doption>
        </template>
      </a-dropdown>
      <div class="login-form-shell">
        <div class="login-mobile-brand">
          <span class="default-brand-mark" aria-hidden="true"><img :src="opendataLogo" alt="" /></span>
          <span>{{ t('shell.appName') }}</span>
        </div>

        <template v-if="view === 'login'">
        <h2 class="login-view-title">{{ t('loginExtra.accountTab') }}</h2>

        <a-form
          :model="form"
          layout="vertical"
          scroll-to-first-error
          @submit-success="handleSubmit"
        >
          <a-form-item
            field="username"
            :hide-asterisk="true" :hide-label="true"
            :rules="[{ required: true, message: t('login.usernamePlaceholder') }]"
          >
            <a-input
              v-model="form.username"
              :placeholder="t('login.usernamePlaceholder')"
              autocomplete="username"
              allow-clear
            >
              <template #prefix><IconUser /></template>
            </a-input>
          </a-form-item>

          <a-form-item
            field="password"
            :hide-asterisk="true" :hide-label="true"
            :rules="[{ required: true, message: t('login.passwordPlaceholder') }]"
          >
            <a-input-password
              v-model="form.password"
              :placeholder="t('login.passwordPlaceholder')"
              autocomplete="current-password"
            >
              <template #prefix><IconLock /></template>
            </a-input-password>
          </a-form-item>
          <div class="login-captcha">
            <div class="login-captcha-row">
              <a-input
                v-model="captchaInput"
                class="login-captcha-input"
                :placeholder="t('loginExtra.captchaPlaceholder')"
                :max-length="4"
                autocomplete="off"
              />
              <button
                type="button"
                class="login-captcha-code"
                :title="t('loginExtra.refreshCaptcha')"
                :aria-label="t('loginExtra.refreshCaptcha')"
                @click="generateCaptcha"
              >
                <span class="login-captcha-text">
                  <span
                    v-for="(ch, idx) in captchaCode.split('')"
                    :key="idx"
                    class="login-captcha-char"
                    :style="captchaCharStyle(idx)"
                  >{{ ch }}</span>
                </span>
                <span class="login-captcha-noise" aria-hidden="true"></span>
                <span class="login-captcha-noise login-captcha-noise--two" aria-hidden="true"></span>
              </button>
            </div>
          </div>

          <div class="login-options">
            <a-checkbox v-model="form.remember">{{ t('login.remember') }}</a-checkbox>
            <a-button type="text" class="login-forgot" @click="view = 'forgot'">{{ t('login.forgot') }}</a-button>
          </div>

          <a-button
            class="login-submit"
            type="primary"
            html-type="submit"
            long
            :loading="loading"
          >
            {{ t('login.submit') }}
          </a-button>
        </a-form>
        </template>
        <ForgotPasswordForm v-else @back="view = 'login'" @done="view = 'login'" />
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-view-title { margin: 0 0 24px; text-align: center; font-size: 16px; font-weight: 600; color: var(--color-text-1); }
.login-lang-trigger {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: var(--app-radius-control);
  background: transparent;
  color: var(--color-text-2);
  cursor: pointer;
  transition: color .2s, background .2s;
}
.login-lang-trigger:hover { color: var(--color-text-1); background: var(--color-fill-2); }
.login-lang-trigger:focus-visible { outline: 2px solid rgb(var(--primary-6)); outline-offset: 2px; }
.login-captcha { margin-bottom: 16px; }
.login-captcha-row { display: flex; align-items: stretch; gap: 12px; }
.login-captcha-input { flex: 1; }
.login-captcha-code {
  position: relative;
  width: 124px;
  flex-shrink: 0;
  border: 1px solid var(--color-border-2);
  border-radius: var(--app-radius-control);
  background: linear-gradient(135deg, rgb(var(--primary-1)), rgb(var(--primary-2)));
  cursor: pointer;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: border-color .2s, box-shadow .2s, transform .1s;
}
.login-captcha-code:hover { border-color: rgb(var(--primary-6)); box-shadow: 0 0 0 2px rgb(var(--primary-3)); }
.login-captcha-code:active { transform: scale(.98); }
.login-captcha-text { display: flex; gap: 8px; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 22px; font-weight: 700; user-select: none; }
.login-captcha-char { display: inline-block; }
.login-captcha-noise {
  position: absolute;
  left: 4px; right: 4px; top: 52%;
  height: 1px;
  background: rgb(var(--primary-4));
  transform: rotate(-7deg);
  pointer-events: none;
}
.login-captcha-noise--two { top: 46%; transform: rotate(6deg); background: rgb(var(--primary-3)); }
.login-options { display: flex; justify-content: space-between; align-items: center; }
.login-forgot { color: rgb(var(--primary-6)); font-size: 13px; text-decoration: none; transition: color .2s; }
.login-forgot:hover { color: rgb(var(--primary-7)); }
</style>
