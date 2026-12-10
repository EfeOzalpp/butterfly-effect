import { croppedSize, dragCrop, pxRange, toLength, unitsOf, type CropStart } from "../canvas-crop";

const WIN = { width: 2000, height: 1000 };
const camera = { x: 10, y: -20, zoom: 2 };
const OPEN = { width: { min: 0, max: Infinity }, height: { min: 0, max: Infinity } };

const start = (side: CropStart["side"]): CropStart => ({ side, width: 800, height: 600, camera });

describe("dragCrop", () => {
  it("grows from the right and moves the camera half the change, so the left side stays", () => {
    // 100 screen px at zoom 2 is 50 canvas px
    const result = dragCrop(start("right"), 100, 999, OPEN);
    expect(result).toEqual({ width: 850, height: 600, camera: { ...camera, x: 10 + 50 } });
  });

  it("dragging the left side outward (to the left) grows it and keeps the right side", () => {
    const result = dragCrop(start("left"), -100, 0, OPEN);
    expect(result).toEqual({ width: 850, height: 600, camera: { ...camera, x: 10 - 50 } });
  });

  it("top and bottom change the height", () => {
    expect(dragCrop(start("bottom"), 0, -40, OPEN)).toEqual({ width: 800, height: 580, camera: { ...camera, y: -20 - 20 } });
    expect(dragCrop(start("top"), 0, -40, OPEN)).toEqual({ width: 800, height: 620, camera: { ...camera, y: -20 - 20 } });
  });

  it("stops at the limits, and the camera only moves as far as the canvas did", () => {
    const ranges = { width: { min: 200, max: 900 }, height: OPEN.height };
    expect(dragCrop(start("right"), 10_000, 0, ranges)).toEqual({ width: 900, height: 600, camera: { ...camera, x: 10 + 100 } });
    expect(dragCrop(start("right"), -10_000, 0, ranges).width).toBe(200);
  });
});

describe("units", () => {
  it('a "default" size is px; a set size keeps each side\'s unit', () => {
    expect(unitsOf("default")).toEqual({ width: "px", height: "px" });
    expect(unitsOf({ width: "75vw", height: "900px" })).toEqual({ width: "vw", height: "px" });
    expect(unitsOf({ width: "60vh", height: "80vh" })).toEqual({ width: "vh", height: "vh" });
  });

  it("limits match the notation's: 200 – 4000 px, 10 – 100 of the window", () => {
    expect(pxRange("px", WIN)).toEqual({ min: 200, max: 4000 });
    expect(pxRange("vw", WIN)).toEqual({ min: 200, max: 2000 });
    expect(pxRange("vh", WIN)).toEqual({ min: 100, max: 1000 });
  });

  it("writes px as whole numbers and vw / vh to 2 decimals of the browser window", () => {
    expect(toLength(1234.6, "px", WIN)).toBe("1235px");
    expect(toLength(1491, "vw", WIN)).toBe("74.55vw");
    expect(toLength(333.333, "vh", WIN)).toBe("33.33vh");
    expect(toLength(5000, "vw", WIN)).toBe("100vw");
    expect(toLength(50, "px", WIN)).toBe("200px");
  });

  it("croppedSize writes the dragged size back in the units already used", () => {
    expect(croppedSize({ width: "75vw", height: "80vh" }, 1500, 700, WIN)).toEqual({ width: "75vw", height: "70vh" });
    expect(croppedSize("default", 1500.4, 700.6, WIN)).toEqual({ width: "1500px", height: "701px" });
    expect(croppedSize({ width: "1500px", height: "50vh" }, 1600, 600, WIN)).toEqual({ width: "1600px", height: "60vh" });
  });
});
