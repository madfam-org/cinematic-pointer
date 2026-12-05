#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { version } from '../package.json';

import { createPublicShowreelServer } from './mcp/showreel';

async function main(): Promise<void> {
  const source = await readFile(resolve(__dirname, '../site/web/footage/SOURCE.json'), 'utf-8');
  const server = createPublicShowreelServer(JSON.parse(source), version);
  await server.connect(new StdioServerTransport());
}

void main().catch(() => {
  console.error('Cinematic Pointer MCP could not load the published showreel.');
  process.exitCode = 1;
});
