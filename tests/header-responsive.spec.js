const { test, expect } = require("@playwright/test");
const path = require("path");
const { pathToFileURL } = require("url");

const urlLocal = pathToFileURL(path.resolve(__dirname, "../index.html")).href;

const resoluciones = [
  { nombre: "escritorio", ancho: 1440, alto: 900 },
  { nombre: "tablet", ancho: 768, alto: 1024 },
  { nombre: "movil", ancho: 390, alto: 844 },
  { nombre: "movil-pequeno", ancho: 360, alto: 800 },
];

for (const resolucion of resoluciones) {
  test(`Header responsive - ${resolucion.nombre}`, async ({ page }) => {
    await page.setViewportSize({
      width: resolucion.ancho,
      height: resolucion.alto,
    });

    await page.goto(urlLocal);

    const header = page.locator(".topbar");
    const marca = header.locator(".brand");
    const menu = header.locator('nav[aria-label="Menú principal"]');

    await expect(header).toBeVisible();
    await expect(marca).toBeVisible();
    await expect(menu).toBeVisible();
    await expect(
      header.locator(".header-cta"),
      "GMS-HF02-CTA: accion redundante"
    ).toHaveCount(0);

    await expect(marca).toContainText("VALKYRIE");
    await expect(marca).toContainText("STORE");
    await expect(header.getByText(/explorar/i)).toHaveCount(0);
    await expect(marca).toHaveAttribute("href", "#inicio");

    await expect(menu.locator("a")).toHaveCount(3);

    expect(await menu.locator("a").evaluateAll(enlaces =>
      enlaces.map(enlace => enlace.getAttribute("href"))
    )).toEqual(["#catalogo", "#nosotros", "#contacto"]);

    await expect(header.locator('a[href="#catalogo"]'))
      .toHaveCount(1);

    const cajas = {
      header: await header.boundingBox(),
      marca: await marca.boundingBox(),
      menu: await menu.boundingBox(),
    };

    for (const [nombre, caja] of Object.entries(cajas)) {
      expect(caja, `${nombre} debe tener dimensiones`).not.toBeNull();
      expect(caja.width, `${nombre} debe tener ancho`).toBeGreaterThan(0);
      expect(caja.height, `${nombre} debe tener alto`).toBeGreaterThan(0);
    }

    const seSuperponen = (a, b) =>
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y;

    expect(seSuperponen(cajas.marca, cajas.menu)).toBe(false);

    const hayDesbordamiento = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );

    expect(hayDesbordamiento).toBe(false);

    if (resolucion.ancho <= 900) {
      expect(cajas.menu.y).toBeGreaterThanOrEqual(
        cajas.marca.y + cajas.marca.height,
      );

      const centroMarca = cajas.marca.x + cajas.marca.width / 2;

      expect(Math.abs(centroMarca - resolucion.ancho / 2))
        .toBeLessThanOrEqual(2);
    } else {
      expect(cajas.menu.y).toBeLessThan(cajas.marca.y + cajas.marca.height);

      expect(cajas.menu.x)
        .toBeGreaterThan(cajas.marca.x + cajas.marca.width);
    }

    console.log(`${resolucion.nombre}: HEADER OK`, {
      viewport: resolucion.ancho,
      anchoHeader: cajas.header.width,
      anchoMarca: cajas.marca.width,
      anchoMenu: cajas.menu.width,
      desbordamiento: hayDesbordamiento,
    });
  });
}
