// Renders an .astro file the way the build does, so that a test reads the page's own markup and not a copy of it.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getViteConfig } from 'astro/config';
import { createServer } from 'vite';

interface Part { props?: Record<string, unknown>; slots?: Record<string, string> }

/** The HTML of some files of src/: await render({ 'components/reusable/BugStorm.astro': { props } }). */
export async function render(files: Record<string, Part>): Promise<string[]> {
  const config = await getViteConfig(
    { server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } },
    { logLevel: 'error', devToolbar: { enabled: false } },
  )({ mode: 'test', command: 'serve' });
  // The part that answers web requests: not needed here, and it complains when it's closed this soon.
  config.plugins = config.plugins?.flat().filter((p) => !(p && 'name' in p && p.name === 'astro:server'));
  const server = await createServer(config);
  try {
    const container = await AstroContainer.create({ astroConfig: { site: 'https://example.com' } }), out: string[] = [];
    for (const [file, part] of Object.entries(files)) {
      const { default: component } = await server.ssrLoadModule(`/src/${file}`);
      out.push(await container.renderToString(component, { ...part, partial: !file.startsWith('pages/') }));
    }
    return out;
  } finally { await server.close(); }
}
