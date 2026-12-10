import { anchorLineIndexes, subAnchorLineIndexes } from "../anchors";

describe("anchorLineIndexes", () => {
  const text = [
    "{", //                0
    "  // intro", //       1
    "", //                 2
    "  // Mobile", //      3
    "  mobile: [", //      4
    "    { a: 1 },", //    5
    "  ],", //             6
    '  "laptop": [],', //  7
    "}", //                8
  ].join("\n");

  test("lands on the comment heading right above the key", () => {
    expect(anchorLineIndexes(text, ["mobile"])).toEqual([3]);
  });

  test("finds quoted keys and reports missing ones as null", () => {
    expect(anchorLineIndexes(text, ["laptop", "tablet"])).toEqual([7, null]);
  });

  test("doesn't stop at a key name inside another word", () => {
    expect(anchorLineIndexes("{\n  mobileish: 1,\n  mobile: 2\n}", ["mobile"])).toEqual([2]);
  });
});

describe("subAnchorLineIndexes", () => {
  const text = [
    "{", //                       0
    "  // First preset", //       1
    "  temperate: {", //          2
    "    // Day", //              3
    "    light: {},", //          4
    "    dark: {},", //           5
    "  },", //                    6
    "  // Second preset", //      7
    "  desert: {", //             8
    "    light: {},", //          9
    "    // Night", //            10
    "    dark: {},", //           11
    "  },", //                    12
    "}", //                       13
  ].join("\n");

  test("finds each sub key inside its own section, with its heading", () => {
    const sections = anchorLineIndexes(text, ["temperate", "desert"]);
    expect(sections).toEqual([1, 7]);
    expect(subAnchorLineIndexes(text, sections, ["light", "dark"])).toEqual([
      [3, 5],
      [9, 10],
    ]);
  });

  test("doesn't borrow a key from the next section", () => {
    const noTemperateNight = text.replace("    dark: {},\n  },\n  // Second", "  },\n  // Second");
    const sections = anchorLineIndexes(noTemperateNight, ["temperate", "desert"]);
    expect(subAnchorLineIndexes(noTemperateNight, sections, ["dark"])[0]).toEqual([null]);
  });
});
