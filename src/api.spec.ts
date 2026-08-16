import { describe, it, expect, vi, beforeEach } from 'vitest';
import { KeeplyApi } from './api.js';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function mockResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  };
}

function mockTextResponse(body: string, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body),
    json: () => Promise.resolve({ message: `HTTP ${status}` }),
  };
}

describe('KeeplyApi', () => {
  let api: KeeplyApi;

  beforeEach(() => {
    mockFetch.mockReset();
    api = new KeeplyApi('test-key', 'https://api.test.com');
  });

  describe('listBookmarks', () => {
    it('returns the data array from the paginated response', async () => {
      const bookmarks = [{ id: '1', url: 'https://example.com' }];
      mockFetch.mockResolvedValue(mockResponse({ data: bookmarks, total: 1, page: 1, limit: 500 }));

      const result = await api.listBookmarks();

      expect(Array.isArray(result)).toBe(true);
      expect(result).toEqual(bookmarks);
    });

    it('requests /bookmarks with limit=500', async () => {
      mockFetch.mockResolvedValue(mockResponse({ data: [], total: 0, page: 1, limit: 500 }));

      await api.listBookmarks();

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/bookmarks?limit=500',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'ApiKey test-key',
          }),
        }),
      );
    });

    it('throws on non-ok response', async () => {
      mockFetch.mockResolvedValue(mockResponse({ message: 'Unauthorized' }, 401));

      await expect(api.listBookmarks()).rejects.toThrow('Unauthorized');
    });

    it('joins array error messages with comma', async () => {
      mockFetch.mockResolvedValue(mockResponse({ message: ['field required', 'too short'] }, 400));

      await expect(api.listBookmarks()).rejects.toThrow('field required, too short');
    });
  });

  describe('searchBookmarks', () => {
    it('returns the hits array from the search response', async () => {
      const hits = [{ id: '1', url: 'https://example.com' }];
      mockFetch.mockResolvedValue(mockResponse({ hits }));

      const result = await api.searchBookmarks('test');

      expect(result).toEqual(hits);
    });
  });

  describe('exportBookmarks', () => {
    it('requests /bookmarks/export for json format', async () => {
      mockFetch.mockResolvedValue(mockTextResponse('[]'));

      const result = await api.exportBookmarks('json');

      expect(result).toBe('[]');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/bookmarks/export',
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'ApiKey test-key' }),
        }),
      );
    });

    it('requests /bookmarks/export/html for html format', async () => {
      mockFetch.mockResolvedValue(mockTextResponse('<html></html>'));

      const result = await api.exportBookmarks('html');

      expect(result).toBe('<html></html>');
      expect(mockFetch).toHaveBeenCalledWith('https://api.test.com/bookmarks/export/html', expect.anything());
    });

    it('adds includeTrashed=true when requested', async () => {
      mockFetch.mockResolvedValue(mockTextResponse('[]'));

      await api.exportBookmarks('json', true);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/bookmarks/export?includeTrashed=true',
        expect.anything(),
      );
    });

    it('throws with the server error message on a non-ok response', async () => {
      mockFetch.mockResolvedValue(mockResponse({ message: 'Unauthorized' }, 401));

      await expect(api.exportBookmarks('json')).rejects.toThrow('Unauthorized');
    });
  });
});
