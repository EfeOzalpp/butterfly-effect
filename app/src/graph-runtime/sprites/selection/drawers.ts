// graph-runtime/sprites/selection/drawers.ts
import type { ShapeKey } from './types';
import type { ShapeDrawFn, ShapeDrawOptions, ShapeStyleOptions } from '../../../canvas-engine-2.5d/shapes/types';

import {
  drawClouds,
  drawSnow,
  drawHouse,
  drawPower,
  drawSun,
  drawVilla,
  drawCarFactory,
  drawCar,
  drawSea,
  drawBus,
  drawTrees,
} from '../../../canvas-engine-2.5d/shapes/index';

// Sprites pass the shared timing/layout options, but not shape-specific palettes.
// Keeping palette out of this contract lets each shape keep its own internal palette type.
type SpriteStyleOptions = Omit<ShapeStyleOptions, 'palette'> & { palette?: never };
export type SpriteDrawerOptions = Omit<ShapeDrawOptions, 'style'> & {
  style?: SpriteStyleOptions;
};
export type DrawerFn = ShapeDrawFn<SpriteDrawerOptions>;

const drawSpriteSnow: DrawerFn = (p, x, y, r, opts) => {
  drawSnow(p, x, y, r, { ...opts, showGround: false });
};

// Bridge from graph sprite keys to canvas-engine art drawers.
// The sprite layer decides which drawer to run; the shape files only draw.
export const DRAWERS: Partial<Record<ShapeKey, DrawerFn>> = {
  sea: drawSea,
  trees: drawTrees,
  house: drawHouse,
  power: drawPower,
  carFactory: drawCarFactory,
  car: drawCar,
  bus: drawBus,
  clouds: drawClouds,
  sun: drawSun,
  snow: drawSpriteSnow,
  villa: drawVilla,
};
