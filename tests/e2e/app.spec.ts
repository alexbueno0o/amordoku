/**
 * Recorrido de la app con el proyecto de ejemplo: inicio, editores, generación
 * de pistas en el web worker y vista previa del libro.
 */
import { expect, test } from '@playwright/test';

test('abre el proyecto de ejemplo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Amordoku de Alex y Victoria/ })).toBeVisible();
  await expect(page.getByText(/2\s*casos/)).toBeVisible();
});

test('genera pistas nuevas en el web worker', async ({ page }) => {
  await page.goto('/#/casos/ej1-croqueta');
  await page.getByRole('button', { name: /Generar otras pistas/ }).click();
  await expect(page.getByText(/^¡Listo!/)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('button', { name: /Generar otras pistas/ })).toBeEnabled();
});

test('los editores de personajes y escenarios cargan', async ({ page }) => {
  await page.goto('/#/personajes/victoria');
  await expect(page.locator('input[value="Victoria"]').first()).toBeVisible();
  await page.goto('/#/escenarios/restaurante');
  await expect(page.getByText(/Restaurante italiano/).first()).toBeVisible();
});

test('la vista previa muestra el libro completo', async ({ page }) => {
  await page.goto('/#/libro');
  await page.getByRole('button', { name: /Vista previa e impresión/ }).click();
  await expect(page.getByRole('button', { name: /Abrir para imprimir/ })).toBeVisible();
});
