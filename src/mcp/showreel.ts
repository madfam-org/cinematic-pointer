import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const footage = z
  .object({
    take: z.object({
      page: z.literal('https://enclii.dev/'),
      filmed: z.string().date(),
      seconds: z.number().positive().finite(),
    }),
    publishedClip: z.object({
      file: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.mp4$/),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    }),
    files: z.record(z.string()),
  })
  .refine(({ publishedClip, files }) => Object.hasOwn(files, publishedClip.file));

export function createPublicShowreelServer(raw: unknown, version: string): McpServer {
  const { take, publishedClip } = footage.parse(raw);
  const clip = {
    url: `https://trailer.madfam.io/footage/${publishedClip.file}`,
    sourcePage: take.page,
    filmedOn: take.filmed,
    recordedDurationSeconds: take.seconds,
    mimeType: 'video/mp4',
    width: publishedClip.width,
    height: publishedClip.height,
  };
  const server = new McpServer({ name: 'cinematic-pointer', version });

  server.registerTool(
    'get_public_showreel',
    {
      title: 'Public showreel',
      description: 'Read the published Cinematic Pointer clip and its recorded provenance.',
      inputSchema: z.object({}).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    () => ({
      content: [{ type: 'text', text: JSON.stringify(clip) }],
      structuredContent: clip,
    }),
  );

  return server;
}
