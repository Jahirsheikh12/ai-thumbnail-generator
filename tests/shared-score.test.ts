import { describe, expect, it } from "vitest";
import { scoreVariant } from "@thumbnail/shared";

describe("scoreVariant", () => {
  it("rewards hook trigger words in overlay text", () => {
    const hooked = scoreVariant("WHY THIS CHANGE MATTERS");
    const neutral = scoreVariant("A regular title without trigger");

    expect(hooked.hookStrength).toBeGreaterThan(neutral.hookStrength);
    expect(hooked.overall).toBeGreaterThan(neutral.overall);
  });

  it("penalizes readability for very long overlay text", () => {
    const short = scoreVariant("SHORT TITLE");
    const long = scoreVariant("THIS IS A VERY LONG THUMBNAIL TITLE THAT KEEPS GOING FOR READABILITY PENALTY");

    expect(short.readability).toBeGreaterThan(long.readability);
    expect(long.readability).toBeGreaterThanOrEqual(0.4);
  });
});
