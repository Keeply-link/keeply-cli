import type {
  Bookmark,
  Folder,
  Tag,
  CreateBookmarkPayload,
  UpdateBookmarkPayload,
} from "./types.js";

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export class KeeplyApi {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
  ) {}

  private get headers() {
    return {
      "Content-Type": "application/json",
      Authorization: `ApiKey ${this.apiKey}`,
    };
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const url = `${this.baseUrl.replace(/\/$/, "")}${path}`;
    const res = await fetch(url, {
      ...init,
      headers: { ...this.headers, ...init?.headers },
    });

    if (res.status === 409) {
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        existingTitle?: string;
      };
      const title = body.existingTitle ? ` as "${body.existingTitle}"` : "";
      throw new Error(
        `This URL is already saved${title}. Use --force to save anyway.`,
      );
    }

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      const msg = Array.isArray(body.message)
        ? body.message.join(", ")
        : (body.message ?? `HTTP ${res.status}`);
      throw new Error(msg);
    }

    // 204 No Content
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  async whoami(): Promise<{ email: string; name?: string; isPro: boolean }> {
    return this.request("/users/me");
  }

  // Bookmarks
  async listBookmarks(): Promise<Bookmark[]> {
    // The API returns at most 500 per page.
    const getPage = (page: number) =>
      this.request<PaginatedResponse<Bookmark>>(
        `/bookmarks?limit=500&page=${page}`,
      );
    const first = await getPage(1);
    const pages = Math.ceil(first.total / first.limit);
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, pages - 1) }, (_, i) => getPage(i + 2)),
    );
    return [first, ...rest].flatMap((r) => r.data);
  }

  async getBookmark(id: string): Promise<Bookmark> {
    // No single-get endpoint exists; fetch all and filter
    const all = await this.listBookmarks();
    const found = all.find((b) => b.id === id);
    if (!found) throw new Error(`Bookmark ${id} not found`);
    return found;
  }

  async createBookmark(payload: CreateBookmarkPayload): Promise<Bookmark> {
    return this.request("/bookmarks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateBookmark(
    id: string,
    payload: UpdateBookmarkPayload,
  ): Promise<Bookmark> {
    return this.request(`/bookmarks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  async searchBookmarks(query: string): Promise<Bookmark[]> {
    const res = await this.request<{ hits: Bookmark[] }>(
      `/search?q=${encodeURIComponent(query)}`,
    );
    return res.hits;
  }

  // Folders
  async listFolders(): Promise<Folder[]> {
    return this.request("/folders");
  }

  // Tags
  async listTags(): Promise<Tag[]> {
    return this.request("/tags");
  }
}
