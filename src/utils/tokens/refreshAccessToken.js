import prisma from "../database/connect.js";
import { generateTokens } from "./generateTokens.js";
import { verifyRefreshToken } from "./verifyToken.js";

const refreshAccessToken = async (req, res) => {
  try {
    const oldRefreshToken = req.cookies.refreshToken || req.headers["x-refresh-token"];
    // Verify Refresh Token is valid or not
    const { tokenDetails, error } = await verifyRefreshToken(oldRefreshToken);

    if (error) {
      return res.status(401).send({ status: "failed", message: "Invalid refresh token" });
    }

    // Find User based on Refresh Token detail id
    const user = await prisma.user.findUnique({
      where: { id: tokenDetails.id },
      include: {
        role: true,
      },
    });

    if (!user) {
      return res.status(404).send({ status: "failed", message: "User not found" });
    }

    const userRefreshToken = await prisma.userRefreshToken.findUnique({
      where: { userId: tokenDetails.id },
    });

    if (!userRefreshToken || oldRefreshToken !== userRefreshToken.token || userRefreshToken.blacklisted) {
      return { status: "failed", message: "Unauthorized access" };
    }

    // Generate new access and refresh tokens
    const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await generateTokens(user);
    return {
      newAccessToken: accessToken,
      newRefreshToken: refreshToken,
      newAccessTokenExp: accessTokenExp,
      newRefreshTokenExp: refreshTokenExp,
    };
  } catch (error) {
    res.status(500).send({ status: "failed", message: "Internal server error" });
  }
};

export { refreshAccessToken };
