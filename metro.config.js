const { getDefaultConfig } = require("expo/metro-config");
const https = require("https");
const http = require("http");

const config = getDefaultConfig(__dirname);

function getTargetOrigin() {
  const raw = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

const TARGET_ORIGIN = getTargetOrigin();

config.server = config.server || {};
const prevEnhance = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (metroMiddleware, metroServer) => {
  const baseMiddleware = prevEnhance
    ? prevEnhance(metroMiddleware, metroServer)
    : metroMiddleware;

  return (req, res, next) => {
    if (TARGET_ORIGIN && req.url && req.url.startsWith("/career/v1")) {
      const targetUrl = new URL(req.url, TARGET_ORIGIN);
      const client = targetUrl.protocol === "https:" ? https : http;
      const headers = { ...req.headers, host: targetUrl.host };
      delete headers.origin;
      delete headers.referer;

      const proxyReq = client.request(
        {
          protocol: targetUrl.protocol,
          hostname: targetUrl.hostname,
          port: targetUrl.port || (targetUrl.protocol === "https:" ? 443 : 80),
          path: targetUrl.pathname + targetUrl.search,
          method: req.method,
          headers,
        },
        (proxyRes) => {
          const outHeaders = { ...proxyRes.headers };
          if (outHeaders["set-cookie"]) {
            outHeaders["set-cookie"] = outHeaders["set-cookie"].map((cookie) =>
              cookie
                .replace(/;\s*Domain=[^;]+/gi, "")
                .replace(/;\s*Secure/gi, ""),
            );
          }
          res.writeHead(proxyRes.statusCode || 502, outHeaders);
          proxyRes.pipe(res);
        },
      );

      proxyReq.on("error", (err) => {
        res.writeHead(502, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            status: "ERROR",
            error: { code: "PROXY_ERROR", message: err.message },
          }),
        );
      });

      req.pipe(proxyReq);
      return;
    }

    return baseMiddleware(req, res, next);
  };
};

module.exports = config;
