import { describe, expect, it } from 'vitest';
import { computeImagePlacement, placedImageBounds } from './placement';
import type { FitMode, Rotation } from './types';

const cell = { x: 100, y: 50, width: 120, height: 80 };
const rotations: Rotation[] = [0, 90, 180, 270];
const fits: FitMode[] = ['fill', 'contain'];

describe('colocación de imágenes giradas', () => {
  it.each(rotations)('rotación %i: el centro de la imagen coincide con el de la celda', (rotation) => {
    for (const fit of fits) {
      const placement = computeImagePlacement({ cell, imageWidth: 1600, imageHeight: 900, rotation, fit });
      expect(placement.centerX).toBeCloseTo(cell.x + cell.width / 2, 6);
      expect(placement.centerY).toBeCloseTo(cell.y + cell.height / 2, 6);
      const bounds = placedImageBounds(placement);
      expect(bounds.x + bounds.width / 2).toBeCloseTo(placement.centerX, 6);
      expect(bounds.y + bounds.height / 2).toBeCloseTo(placement.centerY, 6);
    }
  });

  it.each(rotations)('rotación %i: contain cabe dentro de la celda', (rotation) => {
    const placement = computeImagePlacement({ cell, imageWidth: 1600, imageHeight: 900, rotation, fit: 'contain' });
    const bounds = placedImageBounds(placement);
    expect(bounds.x).toBeGreaterThanOrEqual(cell.x - 1e-6);
    expect(bounds.y).toBeGreaterThanOrEqual(cell.y - 1e-6);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(cell.x + cell.width + 1e-6);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(cell.y + cell.height + 1e-6);
  });

  it.each(rotations)('rotación %i: fill cubre toda la celda', (rotation) => {
    const placement = computeImagePlacement({ cell, imageWidth: 1600, imageHeight: 900, rotation, fit: 'fill' });
    const bounds = placedImageBounds(placement);
    // En "fill" se recorta con una ruta de recorte: la imagen sobresale por algún lado.
    expect(bounds.x).toBeLessThanOrEqual(cell.x + 1e-6);
    expect(bounds.y).toBeLessThanOrEqual(cell.y + 1e-6);
    expect(bounds.x + bounds.width).toBeGreaterThanOrEqual(cell.x + cell.width - 1e-6);
    expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(cell.y + cell.height - 1e-6);
  });

  it('un giro visual de 90° equivale a 270° en coordenadas PDF', () => {
    expect(computeImagePlacement({ cell, imageWidth: 100, imageHeight: 100, rotation: 90, fit: 'fill' }).pdfRotationDegrees).toBe(270);
    expect(computeImagePlacement({ cell, imageWidth: 100, imageHeight: 100, rotation: 270, fit: 'fill' }).pdfRotationDegrees).toBe(90);
    expect(computeImagePlacement({ cell, imageWidth: 100, imageHeight: 100, rotation: 180, fit: 'fill' }).pdfRotationDegrees).toBe(180);
    expect(computeImagePlacement({ cell, imageWidth: 100, imageHeight: 100, rotation: 0, fit: 'fill' }).pdfRotationDegrees).toBe(0);
  });

  it('una imagen vertical en una celda horizontal se ajusta sin deformarse', () => {
    const placement = computeImagePlacement({ cell, imageWidth: 600, imageHeight: 1200, rotation: 0, fit: 'contain' });
    expect(placement.width / placement.height).toBeCloseTo(0.5, 6);
    const bounds = placedImageBounds(placement);
    expect(bounds.height).toBeCloseTo(cell.height, 6);
    expect(bounds.width).toBeCloseTo(cell.height * 0.5, 6);
  });
});
