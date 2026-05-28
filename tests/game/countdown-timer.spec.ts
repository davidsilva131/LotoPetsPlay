import { test, expect } from '@playwright/test';

const TEST_URL = '/test/countdown-timer';

test.describe('CountdownTimer - Safari WebKit Bug Fix', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(TEST_URL);
    await page.waitForSelector('[data-testid="timer-container"]');
  });

  test('no debe duplicar el timer al pasar de 31 a 30 segundos', async ({ page }) => {
    await page.click('[data-testid="btn-reset-32"]');
    await expect(page.locator('[data-testid="time-display"]')).toContainText('32');

    await page.click('[data-testid="btn-start"]');

    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="time-display"]');
        return el?.textContent?.includes('30');
      },
      { timeout: 10_000 },
    );

    const timerTexts = page.locator('[data-testid="timer-container"] .font-mono');
    const count = await timerTexts.count();
    expect(count).toBe(1);
  });

  test('debe mostrar exactamente un elemento con el tiempo formateado', async ({ page }) => {
    await page.click('[data-testid="btn-set-urgent"]');
    await page.waitForTimeout(500);

    const timeElements = page.locator('[data-testid="timer-container"]').getByText(/00:30/);
    await expect(timeElements).toHaveCount(1);
  });

  test('debe cambiar a color rojo sin superposicion visual', async ({ page }) => {
    await page.click('[data-testid="btn-reset-32"]');
    await page.click('[data-testid="btn-start"]');

    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="time-display"]');
        return el?.textContent?.includes('30');
      },
      { timeout: 10_000 },
    );

    const timerContainer = page.locator('[data-testid="timer-container"]');
    const screenshot = await timerContainer.screenshot();
    expect(screenshot).toBeTruthy();

    const allTextNodes = await page.evaluate(() => {
      const container = document.querySelector('[data-testid="timer-container"]');
      if (!container) return [];
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      const texts: string[] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.textContent?.trim();
        if (text && /\d{2}:\d{2}/.test(text)) {
          texts.push(text);
        }
      }
      return texts;
    });

    expect(allTextNodes.length).toBeLessThanOrEqual(1);
  });

  test('no debe tener elementos con blur absoluto superpuestos', async ({ page }) => {
    await page.click('[data-testid="btn-set-urgent"]');
    await page.waitForTimeout(500);

    const blurElements = await page.evaluate(() => {
      const container = document.querySelector('[data-testid="timer-container"]');
      if (!container) return 0;
      const elements = container.querySelectorAll('.blur-lg, .blur-md, .blur-sm');
      return elements.length;
    });

    expect(blurElements).toBe(0);
  });

  test('debe renderizar correctamente en estado spinning', async ({ page }) => {
    await page.click('[data-testid="btn-set-spinning"]');
    await page.waitForTimeout(500);

    const spinningText = page.locator('[data-testid="timer-container"] .font-mono');
    await expect(spinningText).toContainText('GIRANDO');

    const timeTexts = await page.evaluate(() => {
      const container = document.querySelector('[data-testid="timer-container"]');
      if (!container) return [];
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      const texts: string[] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.textContent?.trim();
        if (text && /\d{2}:\d{2}/.test(text)) {
          texts.push(text);
        }
      }
      return texts;
    });

    expect(timeTexts.length).toBe(0);
  });

  test('barra de progreso debe cambiar de verde a rojo en urgencia', async ({ page }) => {
    await page.click('[data-testid="btn-reset-35"]');
    await page.click('[data-testid="btn-start"]');

    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="time-display"]');
        return el?.textContent?.includes('34');
      },
      { timeout: 10_000 },
    );

    const greenBar = page.locator(
      '[data-testid="timer-container"] .bg-gradient-to-r.from-green-500',
    );
    await expect(greenBar).toBeVisible();

    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="time-display"]');
        return el?.textContent?.includes('29');
      },
      { timeout: 15_000 },
    );

    const redBar = page.locator('[data-testid="timer-container"] .bg-gradient-to-r.from-red-500');
    await expect(redBar).toBeVisible();
  });

  test('mensaje de urgencia debe aparecer solo cuando timeRemaining <= 30', async ({ page }) => {
    await page.click('[data-testid="btn-reset-32"]');
    await page.waitForTimeout(300);

    const urgentMessage = page
      .locator('[data-testid="timer-container"]')
      .getByText('Últimos segundos');
    await expect(urgentMessage).not.toBeVisible();

    await page.click('[data-testid="btn-set-urgent"]');
    await page.waitForTimeout(300);

    await expect(urgentMessage).toBeVisible();
  });

  test('cuenta regresiva de 10 a 0 sin duplicados', async ({ page }) => {
    test.setTimeout(60_000);
    await page.click('[data-testid="btn-set-urgent"]'); // Empieza en 30s
    await page.click('[data-testid="btn-start"]');

    // Esperar a que llegue a 10 (tarda 20s desde 30)
    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="time-display"]');
        return el?.textContent?.includes('10');
      },
      { timeout: 30_000 },
    );

    for (let i = 10; i >= 0; i--) {
      await page.waitForFunction(
        (target) => {
          const el = document.querySelector('[data-testid="time-display"]');
          return el?.textContent?.includes(String(target));
        },
        i,
        { timeout: 5_000 },
      );

      const timeTexts = await page.evaluate(() => {
        const container = document.querySelector('[data-testid="timer-container"]');
        if (!container) return [];
        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
        const texts: string[] = [];
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const text = node.textContent?.trim();
          if (text && /\d{2}:\d{2}/.test(text)) {
            texts.push(text);
          }
        }
        return texts;
      });

      expect(timeTexts.length).toBeLessThanOrEqual(1);
    }
  });
});
