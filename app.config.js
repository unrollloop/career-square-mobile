const baseConfig = require("./app.json").expo;

function getSiteHost() {
  const raw = process.env.EXPO_PUBLIC_SITE_URL?.trim() || process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.hostname : null;
  } catch {
    return null;
  }
}

module.exports = () => {
  const host = getSiteHost();

  const ios = {
    ...baseConfig.ios,
    ...(host ? { associatedDomains: [`applinks:${host}`] } : {}),
  };

  const android = {
    ...baseConfig.android,
    ...(host
      ? {
          intentFilters: [
            {
              action: "VIEW",
              autoVerify: true,
              data: [
                {
                  scheme: "https",
                  host,
                  pathPrefix: "/career/v1/auth/magic",
                },
                {
                  scheme: "https",
                  host,
                  pathPrefix: "/auth/magic",
                },
              ],
              category: ["BROWSABLE", "DEFAULT"],
            },
          ],
        }
      : {}),
  };

  return {
    ...baseConfig,
    ios,
    android,
  };
};
