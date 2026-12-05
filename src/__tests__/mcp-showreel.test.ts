import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

import { createPublicShowreelServer } from '../mcp/showreel';

const source = resolve(__dirname, '../../site/web/footage/SOURCE.json');

describe('Cinematic Pointer public showreel MCP', () => {
  it('a local stdio client discovers and reads the only published clip from an unrelated cwd', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'cinematic-pointer-mcp-'));
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [createRequire(__filename).resolve('tsx/cli'), resolve(__dirname, '../mcp.ts')],
      cwd,
    });
    const client = new Client({ name: 'showreel-test', version: '1.0.0' });

    try {
      await client.connect(transport);
      const { tools } = await client.listTools();
      expect(tools.map(({ name }) => name)).toEqual(['get_public_showreel']);
      expect(tools[0].annotations?.readOnlyHint).toBe(true);

      const result = await client.callTool({ name: 'get_public_showreel', arguments: {} });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toEqual({
        url: 'https://trailer.madfam.io/footage/enclii-landing-take.mp4',
        sourcePage: 'https://enclii.dev/',
        filmedOn: '2026-11-18',
        recordedDurationSeconds: 16.4,
        mimeType: 'video/mp4',
        width: 960,
        height: 540,
      });

      const unexpected = await client.callTool({
        name: 'get_public_showreel',
        arguments: { url: 'https://example.invalid/' },
      });
      expect(unexpected.isError).toBe(true);
    } finally {
      await transport.close();
      await rm(cwd, { recursive: true, force: true });
    }
  });

  it('refuses an unapproved origin, path escape, or an unrecorded clip at startup', async () => {
    const record = JSON.parse(await readFile(source, 'utf-8'));
    expect(() =>
      createPublicShowreelServer(
        { ...record, take: { ...record.take, page: 'https://example.invalid/' } },
        '1',
      ),
    ).toThrow();
    for (const file of ['../take.mp4', 'unrecorded.mp4']) {
      expect(() =>
        createPublicShowreelServer(
          { ...record, publishedClip: { ...record.publishedClip, file } },
          '1',
        ),
      ).toThrow();
    }
  });
});
