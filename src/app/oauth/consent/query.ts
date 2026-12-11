/**
 * Rebuilds the query string from Next's `searchParams`. Repeated keys arrive as
 * arrays and must all be kept: the OAuth signature covers every `ba_param`.
 */
export function toSearchParams(
  params: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of [value].flat()) {
      if (item !== undefined) query.append(key, item);
    }
  }
  return query;
}
