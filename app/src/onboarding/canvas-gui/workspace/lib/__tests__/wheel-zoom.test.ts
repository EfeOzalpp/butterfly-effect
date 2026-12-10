import { wheelDeltaPx, wheelZoom, zoomAtPoint, zoomPercent } from "../wheel-zoom";

const RANGE = { min: 0.25, max: 4 };

describe("zoomPercent", () => {
  it("0% is farthest out, 100% farthest in, and the opening 1x is halfway", () => {
    expect(zoomPercent(0.25, RANGE)).toBe(0);
    expect(zoomPercent(4, RANGE)).toBe(100);
    expect(zoomPercent(1, RANGE)).toBe(50);
    expect(zoomPercent(2, RANGE)).toBe(75);
  });
});

describe("wheelZoom", () => {
  it("scrolling up zooms in, down zooms out, by the same factor each way", () => {
    const zoomedIn = wheelZoom(1, -100, RANGE);
    expect(zoomedIn).toBeGreaterThan(1);
    expect(wheelZoom(zoomedIn, 100, RANGE)).toBeCloseTo(1);
  });

  it("stays within the range", () => {
    expect(wheelZoom(3.9, -10_000, RANGE)).toBe(4);
    expect(wheelZoom(0.3, 10_000, RANGE)).toBe(0.25);
  });

  it("reads line and page deltas as px", () => {
    expect(wheelDeltaPx({ deltaY: 3, deltaMode: 0 })).toBe(3);
    expect(wheelDeltaPx({ deltaY: 3, deltaMode: 1 })).toBe(48);
    expect(wheelDeltaPx({ deltaY: 1, deltaMode: 2 })).toBe(800);
  });
});

describe("zoomAtPoint", () => {
  it("keeps the point under the cursor in place", () => {
    const camera = { x: 10, y: 20, zoom: 1 };
    const offset = { x: 100, y: -50 };
    const next = zoomAtPoint(camera, 2, offset);

    // the canvas point under the cursor is offset / zoom from the plane's centre;
    // after zooming, centre + that point * new zoom must land on the cursor again
    const centreShift = { x: next.x - camera.x, y: next.y - camera.y };
    expect(offset.x - centreShift.x).toBeCloseTo((offset.x / camera.zoom) * next.zoom);
    expect(offset.y - centreShift.y).toBeCloseTo((offset.y / camera.zoom) * next.zoom);
    expect(next.zoom).toBe(2);
  });

  it("zooming on the centre doesn't move the camera", () => {
    expect(zoomAtPoint({ x: 5, y: 5, zoom: 1 }, 3, { x: 0, y: 0 })).toEqual({ x: 5, y: 5, zoom: 3 });
  });
});
