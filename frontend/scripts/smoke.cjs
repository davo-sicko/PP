// Run against the isolated servers started by scripts/check-local.ps1.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.SMOKE_URL || 'http://localhost:15173';
const output = path.resolve(__dirname, '../../.local-check');
fs.mkdirSync(output, { recursive: true });
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0o8AAAAASUVORK5CYII=', 'base64');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  async function login(p, name) {
    await p.goto(base + '/login');
    await p.locator('[name=login]').fill(name);
    await p.locator('[name=password]').fill('IntegrationDemo123!');
    await p.getByRole('button', { name: 'Войти', exact: true }).click();
    await p.waitForURL(base + '/');
  }
  async function navigate(label) { await page.locator('aside').getByRole('link', { name: label, exact: true }).click(); }
  try {
    await login(page, 'demo_alice');
    await page.getByLabel('Текст публикации').fill('Проверка API через существующий интерфейс');
    await page.getByRole('button', { name: 'Опубликовать', exact: true }).click();
    await page.getByText('Проверка API через существующий интерфейс', { exact: true }).first().waitFor();
    await page.getByLabel('Лайк публикации').first().click();
    await page.getByLabel('Комментарии публикации').first().click();
    await page.getByLabel('Комментарий', { exact: true }).fill('Комментарий из браузера');
    await page.getByRole('button', { name: 'Отправить', exact: true }).click();
    await page.getByText('Комментарий из браузера', { exact: false }).waitFor();
    await page.screenshot({ path: path.join(output, 'feed.png'), fullPage: true });
    await page.reload();
    await page.getByLabel('Текст публикации').waitFor(); // refresh cookie restored the session
    await page.locator('aside a[href="/profile"]').click();
    await page.getByRole('button', { name: 'Редактировать', exact: true }).click();
    await page.getByLabel('Описание профиля').fill('Описание из браузера');
    await page.getByLabel('Аватар', { exact: true }).setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: png });
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.getByText('Описание из браузера', { exact: true }).waitFor();

    await navigate('Музыка');
    await page.getByLabel('Название: Мои плейлисты').fill('Тестовый плейлист');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();
    await page.getByLabel('Сохранить в коллекцию').first().selectOption({ label: 'Тестовый плейлист' });
    await page.getByRole('button', { name: 'Сохранить', exact: true }).first().click();
    await page.getByRole('heading', { name: 'Демо-трек', exact: true }).click();
    await page.waitForFunction(() => { const a = document.querySelector('audio'); return a && !a.paused && a.readyState >= 2; });
    const audioSource = await page.locator('audio').getAttribute('src');
    await navigate('Видео');
    assert.equal(await page.locator('audio').getAttribute('src'), audioSource);

    // Generate a genuine WebM fixture in the browser rather than a renamed binary.
    const fixturePath = process.env.SMOKE_VIDEO || path.join(output, 'fixture.mp4');
    const externalVideo = fs.existsSync(fixturePath);
    const webm = externalVideo ? fs.readFileSync(fixturePath) : await page.evaluate(async () => {
      const canvas = document.createElement('canvas'); canvas.width = 160; canvas.height = 90; document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f97316'; ctx.fillRect(0, 0, 160, 90);
      const stream = canvas.captureStream(0), recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
      const chunks = [], result = new Promise(resolve => { recorder.ondataavailable = e => chunks.push(e.data); recorder.onstop = async () => resolve(Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))); });
      recorder.start();
      for (let i=0;i<15;i++) { ctx.fillStyle = i % 2 ? '#f97316' : '#ffffff'; ctx.fillRect(0, 0, 160, 90); stream.getVideoTracks()[0].requestFrame(); await new Promise(resolve => setTimeout(resolve, 100)); }
      recorder.stop(); const data = await result; stream.getTracks().forEach(t => t.stop()); canvas.remove(); return data;
    });
    assert.ok(webm.length > 512, `WebM fixture has no frames (${webm.length} bytes)`);
    await page.getByRole('button', { name: 'Загрузить видео' }).click();
    await page.getByLabel('Название публикации').fill('Проверка WebM');
    await page.getByLabel('Описание видео').fill('Настоящий тестовый видеофайл');
    await page.getByLabel('Видеофайл').setInputFiles({ name: externalVideo ? 'fixture.mp4' : 'fixture.webm', mimeType: externalVideo ? 'video/mp4' : 'video/webm', buffer: Buffer.from(webm) });
    await page.getByRole('button', { name: 'Опубликовать', exact: true }).click();
    await page.getByRole('heading', { name: 'Проверка WebM', exact: true }).click();
    await page.locator('video').waitFor();
    await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
    await page.locator('video').evaluate(v => v.play());
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    await page.screenshot({ path: path.join(output, 'video.png'), fullPage: true });

    await navigate('Картинки');
    await page.getByRole('button', { name: 'Создать доску' }).click();
    await page.getByLabel('Название: Мои доски').fill('Тестовая доска');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();
    await page.getByRole('button', { name: 'Загрузить изображение' }).click();
    await page.getByLabel('Название публикации').fill('Тестовый PNG');
    await page.getByLabel('Изображение', { exact: true }).setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: png });
    await page.getByRole('button', { name: 'Опубликовать', exact: true }).click();
    const card = page.locator('.break-inside-avoid').filter({ hasText: 'Тестовый PNG' });
    await card.hover(); await card.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.getByLabel('Сохранить в коллекцию').selectOption({ label: 'Тестовая доска' });
    await page.getByRole('button', { name: 'Сохранить', exact: true }).first().click();
    await page.waitForFunction(() => [...document.querySelectorAll('img')].some(i => i.alt === 'Тестовый PNG' && i.complete && i.naturalWidth > 0));

    await navigate('Новости');
    await page.getByRole('heading', { name: 'Добро пожаловать в MultiApp' }).waitFor();
    await page.getByRole('link', { name: 'Поиск', exact: true }).click();
    await page.getByLabel('Поисковый запрос').fill('demo_bob');
    await page.getByRole('button', { name: 'Найти', exact: true }).click();
    await page.getByRole('link').filter({ hasText: 'demo_bob' }).last().click();
    await page.getByRole('button', { name: 'Подписаться', exact: true }).click();
    await page.getByRole('button', { name: 'Отписаться', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Написать', exact: true }).click();
    await page.getByLabel('Сообщение', { exact: true }).waitFor();
    const otherContext = await browser.newContext();
    const other = await otherContext.newPage(); other.on('pageerror', e => errors.push(e.message));
    await login(other, 'demo_bob');
    await other.locator('aside').getByRole('link', { name: 'Чаты', exact: true }).click();
    await other.getByText('Соединение установлено', { exact: true }).waitFor();
    await page.getByLabel('Сообщение', { exact: true }).fill('Привет по WebSocket');
    await page.getByLabel('Отправить сообщение').click();
    await other.getByText('Привет по WebSocket', { exact: true }).last().waitFor();
    await page.screenshot({ path: path.join(output, 'chat.png'), fullPage: true });
    await page.getByRole('link', { name: 'Уведомления', exact: true }).click();
    await page.getByRole('heading', { name: 'Уведомления' }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('link', { name: 'Главная', exact: true }).last().click();
    await page.getByText('Проверка API через существующий интерфейс', { exact: true }).waitFor();
    await page.screenshot({ path: path.join(output, 'mobile.png'), fullPage: true });
    await page.getByRole('button', { name: 'Выйти', exact: true }).last().click();
    await page.waitForURL(base + '/login');
    await page.goto(base + '/register');
    await page.locator('[name=displayName]').fill('Browser User');
    await page.locator('[name=username]').fill('browser_user');
    await page.locator('[name=email]').fill('browser_user@example.com');
    await page.locator('[name=phone]').fill('+79995556677');
    await page.locator('[name=birthDate]').fill('2000-01-01');
    await page.locator('[name=password]').fill('IntegrationDemo123!');
    await page.locator('[name=passwordConfirm]').fill('IntegrationDemo123!');
    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click();
    await page.waitForURL(base + '/');
    assert.deepEqual(errors, [], 'Browser runtime errors');
    console.log('PASS: registration/session, profile/avatar, posts/comments, playlist/audio, real video/PNG, boards, news/search/follow, two-user WebSocket, mobile navigation, logout');
  } catch (error) {
    await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true });
    console.error('Browser errors:', errors); throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
