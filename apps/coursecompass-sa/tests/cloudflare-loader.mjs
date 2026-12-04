const cloudflareWorkersMockUrl = new URL(
  "./cloudflare-workers-mock.mjs",
  import.meta.url,
).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "cloudflare:workers") {
    return { shortCircuit: true, url: cloudflareWorkersMockUrl };
  }
  if (
    specifier === "./coursecompass" &&
    context.parentURL?.endsWith("/lib/admission-rules.ts")
  ) {
    return {
      shortCircuit: true,
      url: new URL("../lib/coursecompass.ts", import.meta.url).href,
    };
  }
  if (
    specifier.startsWith("./") &&
    !/\.[cm]?[jt]sx?$/.test(specifier) &&
    (context.parentURL?.includes("/lib/search/") || context.parentURL?.includes("/lib/courses/"))
  ) {
    return {
      shortCircuit: true,
      url: new URL(`${specifier}.ts`, context.parentURL).href,
    };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[a-z]+$/i.test(specifier) && context.parentURL?.includes("/lib/")) {
    return { shortCircuit: true, url: new URL(`${specifier}.ts`, context.parentURL).href };
  }
  return nextResolve(specifier, context);
}
