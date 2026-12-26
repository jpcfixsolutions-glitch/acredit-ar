export function publicConfig(apiUrl: string | undefined) {
  const url = URL.parse(apiUrl ?? 'http://127.0.0.1:3000/api/v1')
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error('Revisá VITE_API_URL')
  return { apiUrl: url.href }
}
