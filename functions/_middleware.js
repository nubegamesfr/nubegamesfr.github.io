// Empeche l'indexation de l'adresse de test *.pages.dev (le vrai domaine reste indexable)
export async function onRequest(context) {
  const response = await context.next();
  if (new URL(context.request.url).hostname.endsWith(".pages.dev")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}
