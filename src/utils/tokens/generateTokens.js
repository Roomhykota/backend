
import jwt from "jsonwebtoken";
import { ServerConfig } from "../../config/index.js";
import prisma from "../database/connect.js";

const generateTokens = async (user) => {
  try {
    const payload = { id: user.id, role: user.roleId };

    // Generate access token with expiration time
    const accessTokenExp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 15; // Set expiration to 15 days from now
    const accessToken = jwt.sign({ ...payload, exp: accessTokenExp }, process.env.JWT_ACCESS_TOKEN_SECRET_KEY);

    // Generate refresh token with expiration time
    const refreshTokenExp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30; // Set expiration to 30 days from now
    const refreshToken = jwt.sign({ ...payload, exp: refreshTokenExp }, process.env.JWT_REFRESH_TOKEN_SECRET_KEY);

    // Delete existing refresh token
    await prisma.userRefreshToken.deleteMany({
      where: { userId: user.id },
    });

    // Save new refresh token
    await prisma.userRefreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
      },
    });

    return Promise.resolve({ accessToken, refreshToken, accessTokenExp, refreshTokenExp });
  } catch (error) {
    return Promise.reject(error);
  }
};

const generateTokenForResetPassword = async (user) => {
  try {
    const payload = { id: user.id, roles: user.roles };
    const secret = ServerConfig.JWT_EMAIL_RESET_SECRET;
    const token = jwt.sign({ userID: user.id }, secret, { expiresIn: "15m" });
    return token;
  } catch (error) {
    return Promise.reject(error);
  }
};

export { generateTokens, generateTokenForResetPassword };
