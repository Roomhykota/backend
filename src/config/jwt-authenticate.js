import JWT from "passport-jwt";
import passport from "passport";
import { ServerConfig } from "./index.js";
import prisma from "../utils/database/connect.js";

const JwtStrategy = JWT.Strategy;
const ExtractJwt = JWT.ExtractJwt;

const opts = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: ServerConfig.JWT_ACCESS_SECRET,
};

passport.use(
  new JwtStrategy(opts, async function (jwt_payload, done) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: jwt_payload.id },
        // select: {
        //   id: true,
        //   email: true,
        //   name: true,
        //   referralCode: true,
        //   isVerified: true,
        //   image: true,
        //   role: true,
        //   // Exclude password field
        // },
      });
      if (user) {
        return done(null, user);
      } else {
        return done(null, false);
      }
    } catch (error) {
      return done(error, false);
    }
  })
);
