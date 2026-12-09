import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { divisions, type Division } from '../../data/divisions';

export function getStaticPaths() {
  return divisions.map((d) => ({ params: { division: d.key }, props: { d } }));
}

export async function GET(context: APIContext) {
  const { d } = context.props as { d: Division };
  const posts = (await getCollection('publications', ({ data }) => !data.draft && data.division === d.key)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
  return rss({
    title: d.name,
    description: d.tagline,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.pubDate,
      link: `/${d.path}/${p.id}/`,
    })),
  });
}
