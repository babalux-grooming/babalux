const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=15, s-maxage=15",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin"
};

const ALLOWED_ORIGINS = new Set([
  "https://babalux.uk",
  "https://www.babalux.uk",
  "https://premium-grooming-preview-uk.netlify.app"
]);

function json(data, status = 200, origin = null) {
  const headers = { ...HEADERS };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const originHeader = request.headers.get("Origin");
    const origin = originHeader ? originHeader : null;

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed." }, 403);
    }

    if (request.method === "OPTIONS") {
      if (!origin) return json({ error: "Origin required." }, 403);
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "Content-Type",
          "access-control-max-age": "600",
          "vary": "Origin"
        }
      });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Read-only catalogue endpoint. Use GET." }, 405, origin);
    }

    if (url.pathname !== "/api/products") {
      return json({ error: "Not found." }, 404, origin);
    }

    try {
      const result = await env.DB.prepare(
        "SELECT slug,name,category,price_pence,image_url,description,tags_json FROM products WHERE is_active=1 ORDER BY name"
      ).all();

      const products = (result.results || []).map((p) => ({
        id: p.slug,
        name: p.name,
        category: p.category || "",
        pricePence: Number(p.price_pence),
        image: p.image_url || "",
        description: p.description || "",
        tags: (() => {
          try {
            const parsed = JSON.parse(p.tags_json || "[]");
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        })()
      }));

      if (request.method === "HEAD") {
        return new Response(null, { status: 200, headers: HEADERS });
      }
      return json({ products, count: products.length, source: "babalux-admin-db" }, 200, origin);
    } catch (error) {
      return json({ error: "Catalogue is temporarily unavailable." }, 503, origin);
    }
  }
};
