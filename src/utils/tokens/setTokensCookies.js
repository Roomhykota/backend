import { DOMAIN, NODE_ENV } from "../../config/server-config.js";

const setTokensCookies = (res, accessToken, refreshToken, newAccessTokenExp, newRefreshTokenExp, appType = "web") => {
  const now = Math.floor(Date.now() / 1000);

  // Ensure tokens have a minimum valid expiry
  const accessTokenMaxAge = newAccessTokenExp > now ? (newAccessTokenExp - now) * 1000 : 10 * 60 * 1000;
  const refreshTokenMaxAge = newRefreshTokenExp > now ? (newRefreshTokenExp - now) * 1000 : 7 * 24 * 60 * 60 * 1000; // 7 days fallback

  const cookieOptions = {
    httpOnly: true,
    secure: NODE_ENV === "PROD",
    sameSite: NODE_ENV === "PROD" ? "none" : "lax",
    domain: DOMAIN,
  };
  const prefix = appType;
  res.cookie(`${prefix}_access_token`, accessToken, { ...cookieOptions, maxAge: accessTokenMaxAge });
  res.cookie(`${prefix}_refresh_token`, refreshToken, { ...cookieOptions, maxAge: refreshTokenMaxAge });

  // `is_auth` should not be `httpOnly` since frontend reads it
  res.cookie(`${prefix}_is_auth`, true, {
    httpOnly: false,
    secure: NODE_ENV === "PROD",
    sameSite: NODE_ENV === "PROD" ? "none" : "lax",
    domain: DOMAIN,
    maxAge: refreshTokenMaxAge,
  });
};

const clearCookies = (res, appType = "web") => {
  const cookieOptions = {
    httpOnly: true,
    secure: NODE_ENV === "PROD",
    sameSite: NODE_ENV === "PROD" ? "none" : "lax",
    domain: DOMAIN,
    path: "/",
  };

  res.clearCookie(`${appType}_access_token`, cookieOptions);
  res.clearCookie(`${appType}_refresh_token`, cookieOptions);
  res.clearCookie(`${appType}_is_auth`, {
    ...cookieOptions,
    httpOnly: false,
  });
};

export { setTokensCookies, clearCookies };
