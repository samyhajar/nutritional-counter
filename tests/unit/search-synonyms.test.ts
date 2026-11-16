import { describe, expect, it } from "vitest";

import { expandQuery, expandWord } from "@/features/nutrition/domain/search-synonyms";

describe("search synonyms", () => {
  it("maps Austrian and German terms to the Swiss table's words", () => {
    expect(expandWord("Huhn")).toContain("poulet");
    expect(expandWord("Hendl")).toContain("chicken");
    expect(expandWord("Topfen")).toContain("quark");
    expect(expandWord("Erdäpfel")).toContain("potato");
  });

  it("keeps unknown words as they are", () => {
    expect(expandWord("Agar")).toEqual(["agar"]);
  });

  it("expands each word of a multi-word query independently", () => {
    const groups = expandQuery("Huhn Brust");
    expect(groups).toHaveLength(2);
    expect(groups[0]).toContain("poulet");
    expect(groups[1]).toEqual(["brust"]);
  });
});
