import { test, expect } from '@playwright/test';

test.describe('Login flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const acceptCookiesBtn = page.getByRole('button', { name: 'Aceptar Cookies' });
    if (await acceptCookiesBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await acceptCookiesBtn.click();
      await page.waitForTimeout(300);
    }
  });

  test('should open login modal', async ({ page }) => {
    const loginBtn = page.getByRole('button', { name: 'INICIO DE SESIÓN' });
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Iniciar Sesión')).toBeVisible();
    await expect(
      dialog.getByText('Ingresa tus credenciales para acceder a tu cuenta'),
    ).toBeVisible();
  });

  test('should show validation errors for empty fields', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Iniciar Sesión' }).click();

    await expect(dialog.getByText('Debe tener al menos 3 caracteres')).toBeVisible();
    await expect(dialog.getByText('La contraseña debe tener al menos 8 caracteres')).toBeVisible();
  });

  test('should show validation error for invalid email format', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const emailField = dialog.locator('input[type="text"]');
    await emailField.fill('not-an-email');
    await emailField.blur();
    await page.waitForTimeout(200);

    await dialog.getByRole('button', { name: 'Iniciar Sesión' }).click();

    await expect(dialog.getByText('Ingresa un email o nombre de usuario válido')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.locator('input[type="text"]').fill('test@test.com');
    await dialog.locator('input[type="password"]').fill('wrongpassword123');
    await dialog.getByRole('button', { name: 'Iniciar Sesión' }).click();

    const toast = page.locator('[data-sonner-toaster]');
    await expect(toast).toBeVisible({ timeout: 10_000 });
    const toastText = await toast.textContent();
    expect(toastText).toMatch(/Credenciales inválidas|error|invalid/i);
  });

  test('should show password toggle', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const passwordInput = dialog.locator('input[type="password"]');
    await expect(passwordInput).toBeVisible();

    const toggleBtn = dialog.getByRole('button', { name: /Mostrar contrasena/i });
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    const textInput = dialog.locator('input[type="text"][autocomplete="current-password"]');
    await expect(textInput).toBeVisible();
  });

  test('should close modal on cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).not.toBeVisible();
  });

  test('should navigate to register modal from login', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Regístrate aquí' }).click();
    await expect(dialog.getByText('Crear Cuenta')).toBeVisible({ timeout: 5000 });
  });

  test('should show forgot password link', async ({ page }) => {
    await page.getByRole('button', { name: 'INICIO DE SESIÓN' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const forgotLink = dialog.getByText('¿Olvidaste tu contraseña?');
    await expect(forgotLink).toBeVisible();
  });
});
