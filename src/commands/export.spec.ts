import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Command } from 'commander';
import { writeFile } from 'fs/promises';

// Default: valid config
let mockRequireConfig = () => ({
  apiKey: 'test-key',
  apiUrl: 'https://api.test.com',
});

vi.mock('../config.js', () => ({
  requireConfig: () => mockRequireConfig(),
}));

vi.mock('fs/promises', () => ({
  writeFile: vi.fn(),
}));

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

import { registerExportCommand } from './export.js';

function mockTextResponse(body: string, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body),
    json: () => Promise.resolve({ message: `HTTP ${status}` }),
  };
}

function mockErrorResponse(message: string, status = 500) {
  return {
    ok: false,
    status,
    text: () => Promise.resolve(''),
    json: () => Promise.resolve({ message }),
  };
}

describe('export command', () => {
  let program: Command;
  let stdout: string[];
  let stderr: string[];

  beforeEach(() => {
    mockFetch.mockReset();
    vi.mocked(writeFile).mockReset();
    mockRequireConfig = () => ({
      apiKey: 'test-key',
      apiUrl: 'https://api.test.com',
    });

    program = new Command();
    program.exitOverride();
    stdout = [];
    stderr = [];

    vi.spyOn(process.stdout, 'write').mockImplementation((data) => {
      stdout.push(String(data));
      return true;
    });
    vi.spyOn(process.stderr, 'write').mockImplementation((data) => {
      stderr.push(String(data));
      return true;
    });
    vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('process.exit');
    }) as () => never);

    registerExportCommand(program);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls GET /bookmarks/export for --format json (default)', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('[]'));

    await program.parseAsync(['node', 'keeply', 'export']);

    expect(mockFetch).toHaveBeenCalledOnce();
    const [calledUrl] = mockFetch.mock.calls[0] as [string, ...unknown[]];
    expect(calledUrl).toBe('https://api.test.com/bookmarks/export');
  });

  it('calls GET /bookmarks/export/html for --format html', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('<!DOCTYPE html><html></html>'));

    await program.parseAsync(['node', 'keeply', 'export', '--format', 'html']);

    expect(mockFetch).toHaveBeenCalledOnce();
    const [calledUrl] = mockFetch.mock.calls[0] as [string, ...unknown[]];
    expect(calledUrl).toBe('https://api.test.com/bookmarks/export/html');
  });

  it('adds includeTrashed=true query param when --include-trashed is set', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('[]'));

    await program.parseAsync(['node', 'keeply', 'export', '--include-trashed']);

    const [calledUrl] = mockFetch.mock.calls[0] as [string, ...unknown[]];
    expect(calledUrl).toBe('https://api.test.com/bookmarks/export?includeTrashed=true');
  });

  it('adds includeTrashed=true for html format with --include-trashed', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('<!DOCTYPE html><html></html>'));

    await program.parseAsync(['node', 'keeply', 'export', '--format', 'html', '--include-trashed']);

    const [calledUrl] = mockFetch.mock.calls[0] as [string, ...unknown[]];
    expect(calledUrl).toBe('https://api.test.com/bookmarks/export/html?includeTrashed=true');
  });

  it('sends Authorization header with ApiKey scheme', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('[]'));

    await program.parseAsync(['node', 'keeply', 'export']);

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Authorization']).toBe('ApiKey test-key');
  });

  it('writes response body to stdout when no --output given', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('[{"id":"bm-1"}]'));

    await program.parseAsync(['node', 'keeply', 'export']);

    expect(stdout.join('')).toBe('[{"id":"bm-1"}]');
  });

  it('writes response body to file and prints "Saved to" on stderr when --output given', async () => {
    mockFetch.mockResolvedValue(mockTextResponse('[{"id":"bm-1"}]'));

    await program.parseAsync(['node', 'keeply', 'export', '--output', 'bookmarks.json']);

    expect(vi.mocked(writeFile)).toHaveBeenCalledWith('bookmarks.json', '[{"id":"bm-1"}]', 'utf8');
    expect(stderr.join('')).toContain('Saved to bookmarks.json');
    expect(stdout).toHaveLength(0);
  });

  it('prints error to stderr and exits 1 on API error', async () => {
    mockFetch.mockResolvedValue(mockErrorResponse('Unauthorized'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(program.parseAsync(['node', 'keeply', 'export'])).rejects.toThrow('process.exit');

    const errorOutput = vi
      .mocked(console.error)
      .mock.calls.map((c) => c.join(' '))
      .join('\n');
    expect(errorOutput).toContain('Unauthorized');
  });

  it('rejects an invalid --format value instead of silently falling back to json', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(program.parseAsync(['node', 'keeply', 'export', '--format', 'xml'])).rejects.toThrow('process.exit');

    expect(mockFetch).not.toHaveBeenCalled();
    const errorOutput = vi
      .mocked(console.error)
      .mock.calls.map((c) => c.join(' '))
      .join('\n');
    expect(errorOutput).toContain('Invalid --format "xml"');
  });

  it('shows helpful error and exits 1 when no API key is configured', async () => {
    mockRequireConfig = () => {
      console.error('Not configured. Run: keeply login  (or: keeply config set-key <api-key>)');
      throw new Error('process.exit');
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(program.parseAsync(['node', 'keeply', 'export'])).rejects.toThrow('process.exit');

    const errorOutput = vi
      .mocked(console.error)
      .mock.calls.map((c) => c.join(' '))
      .join('\n');
    expect(errorOutput).toContain('keeply config set-key');
  });
});
