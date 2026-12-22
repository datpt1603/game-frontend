const FORWARDED_HEADERS = [
  "accept",
  "content-type",
  "x-game-slug",
  "x-telegram-init-data",
  "x-tg-platform",
  "x-forwarded-for",
];

async function proxyRequest(request, context) {
  const backendUrl = process.env.LARAVEL_API_URL;
  if (!backendUrl) {
    return Response.json(
      { message: "Máy chủ chưa cấu hình LARAVEL_API_URL." },
      { status: 500 },
    );
  }

  try {
    const { path = [] } = await context.params;
    const baseUrl = backendUrl.replace(/\/+$/, "");
    const subPath = path.map((segment) => encodeURIComponent(segment)).join("/");
    const incomingUrl = new URL(request.url);
    const headers = new Headers();

    for (const name of FORWARDED_HEADERS) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    if (!forwardedFor) {
      const clientIp = request.headers.get("x-real-ip");
      if (clientIp) headers.set("x-forwarded-for", clientIp);
    }

    const response = await fetch(`${baseUrl}/${subPath}${incomingUrl.search}`, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method)
        ? undefined
        : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });

    const responseHeaders = new Headers();
    const contentType = response.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    responseHeaders.set("cache-control", "no-store");

    if (response.status === 204 || response.status === 304) {
      return new Response(null, { status: response.status, headers: responseHeaders });
    }
    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json(
      { message: "Không thể kết nối máy chủ trò chơi." },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
