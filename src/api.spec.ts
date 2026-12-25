import { describe, it, expect, vi, beforeEach } from "vitest";
import { KeeplyApi } from "./api.js";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function mockResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  };
}

describe("KeeplyApi", () => {
  let api: KeeplyApi;

  beforeEach(() => {
    mockFetch.mockReset();
    api = new KeeplyApi("test-key", "https://api.test.com");
  });

  describe("listBookmarks", () => {
    it("returns the data array from the paginated response", async () => {
      const bookmarks = [{ id: "1", url: "https://example.com" }];
      mockFetch.mockResolvedValue(
        mockResponse({ data: bookmarks, total: 1, page: 1, limit: 500 }),
      );

      const result = await api.listBookmarks();

      expect(Array.isArray(result)).toBe(true);
      expect(result).toEqual(bookmarks);
    });

    it("requests /bookmarks with limit=500", async () => {
      mockFetch.mockResolvedValue(
        mockResponse({ data: [], total: 0, page: 1, limit: 500 }),
      );

      await api.listBookmarks();

      expect(mockFetch).toHaveBeenCalledWith(
        "https://api.test.com/bookmarks?limit=500&page=1",
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "ApiKey test-key",
          }),
        }),
      );
    });

    describe("regressions", () => {
      it("MAD-418: returns the bookmarks of every page, in order", async () => {
        const all = Array.from({ length: 1200 }, (_, i) => ({ id: String(i) }));
        mockFetch.mockImplementation((url: string) => {
          const page = Number(new URL(url).searchParams.get("page") ?? 1);
          const data = all.slice((page - 1) * 500, page * 500);
          return Promise.resolve(
            mockResponse({ data, total: all.length, page, limit: 500 }),
          );
        });

        expect(await api.listBookmarks()).toEqual(all);
        expect(await api.getBookmark("1199")).toEqual({ id: "1199" });
      });
    });

    it("throws on non-ok response", async () => {
      mockFetch.mockResolvedValue(
        mockResponse({ message: "Unauthorized" }, 401),
      );

      await expect(api.listBookmarks()).rejects.toThrow("Unauthorized");
    });

    it("joins array error messages with comma", async () => {
      mockFetch.mockResolvedValue(
        mockResponse({ message: ["field required", "too short"] }, 400),
      );

      await expect(api.listBookmarks()).rejects.toThrow(
        "field required, too short",
      );
    });
  });

  describe("searchBookmarks", () => {
    it("returns the hits array from the search response", async () => {
      const hits = [{ id: "1", url: "https://example.com" }];
      mockFetch.mockResolvedValue(mockResponse({ hits }));

      const result = await api.searchBookmarks("test");

      expect(result).toEqual(hits);
    });
  });
});
