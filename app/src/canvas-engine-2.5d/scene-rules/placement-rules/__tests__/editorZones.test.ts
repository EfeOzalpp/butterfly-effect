import {
  EDITOR_ZONE_DEVICES,
  EDITOR_ZONE_GRID,
  editorZoneBounds,
  editorZonesToPlacements,
  type EditorZone,
} from "../editorZones";
import { ONBOARDING_ZONES } from "../onboarding";

describe("editorZoneBounds", () => {
  test.each(EDITOR_ZONE_DEVICES)("%s zones tile the canvas row by row without gaps", (device) => {
    const { cols, rows } = EDITOR_ZONE_GRID[device];
    const zones = editorZoneBounds(device);
    expect(zones).toHaveLength(cols * rows);

    zones.forEach((zone, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      // each zone starts where the previous one (left / above) ends
      if (c > 0) expect(zone.horizontalK[0]).toBe(zones[i - 1].horizontalK[1]);
      if (r > 0) expect(zone.verticalK[0]).toBe(zones[i - cols].verticalK[1]);
      expect(zone.verticalK[0]).toBeLessThan(zone.verticalK[1]);
      expect(zone.horizontalK[0]).toBeLessThan(zone.horizontalK[1]);
    });

    expect(zones[0]).toMatchObject({ verticalK: [0, 0.1], horizontalK: [0, expect.any(Number) as number] });
    expect(zones[zones.length - 1]).toMatchObject({ verticalK: [0.9, 1], horizontalK: [expect.any(Number) as number, 1] });
  });

  test.each(EDITOR_ZONE_DEVICES)("onboarding.ts lists exactly the fixed %s zones", (device) => {
    expect(ONBOARDING_ZONES[device].map(({ verticalK, horizontalK }) => ({ verticalK, horizontalK }))).toEqual(
      editorZoneBounds(device)
    );
  });
});

describe("editorZonesToPlacements", () => {
  test("one engine zone per device and shape, with spots only for that device", () => {
    const zone = (shapes: EditorZone["shapes"]): EditorZone => ({ verticalK: [0.6, 0.7], horizontalK: [0, 0.5], shapes });
    const rules = editorZonesToPlacements({
      mobile: [zone({ trees: [[0.25, 0.5], [0.75, 0.5]] })],
      tablet: [zone({ villa: [] })],
      laptop: [zone({ trees: [[0.5, 0.5]], villa: [[0.1, 0.9]] })],
    });

    expect(rules).toEqual({
      trees: {
        zones: [
          { verticalK: [0.6, 0.7], horizontalK: [0, 0.5], spots: { mobile: [[0.25, 0.5], [0.75, 0.5]] } },
          { verticalK: [0.6, 0.7], horizontalK: [0, 0.5], spots: { laptop: [[0.5, 0.5]] } },
        ],
      },
      villa: { zones: [{ verticalK: [0.6, 0.7], horizontalK: [0, 0.5], spots: { laptop: [[0.1, 0.9]] } }] },
    });
  });
});
