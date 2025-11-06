import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { ServerConfig } from '../config/index.js';
import { Token } from '../utils/index.js';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { sendEmail } from '../utils/Email/email.js';
import { welcomeEmail } from '../templates/welcomeEmail.js';

const prisma = new PrismaClient();

passport.use(
  new GoogleStrategy(
    {
      clientID: ServerConfig.GOOGLE_CLIENT_ID,
      clientSecret: ServerConfig.GOOGLE_CLIENT_SECRET,
      callbackURL: ServerConfig.GOOGLE_CALLBACK_URL,
      passReqToCallback: true,
    },
    async (req, accessToken, refreshToken, profile, done) => {
      const email = profile._json.email;
      try {
        let user = await prisma.user.findUnique({
          where: { email },
          include: {
            role: true,
          },
        });
        
        if (!user) {
          const randomPassword = Math.random().toString(36).slice(-8);
          const hashedPassword = await bcrypt.hash(randomPassword, 10);
          
          const role = await prisma.role.findFirst({
            where: {
              name: 'TENANT',
            },
          });
          
          user = await prisma.user.create({
            data: {
              email,
              firstName: profile._json.name,
              image: {
                create: {
                  secureUrl: profile._json.picture,
                },
              },
              isVerified: true,
              password: hashedPassword,
              role: {
                connect: {
                  id: role.id,
                },
              },
              phone: profile._json.phone_number ?? '',
            },
          });

          // Fetch the newly created user with relations
          user = await prisma.user.findUnique({
            where: { id: user.id },
            include: {
              role: true,
            },
          });

          // Send welcome email for new users
          try {
            const emailHtml = welcomeEmail({
              firstName: user.firstName,
              lastName: "",
              email: user.email,
            });
            console.log('Sending welcome email to:', user.email);
            await sendEmail(user.email, 'Welcome to Roomhy! 🎉', emailHtml);
          } catch (emailError) {
            console.error('Error sending welcome email:', emailError);
            // Don't fail the authentication if email fails
          }
        }

        // Generate tokens for both new and existing users
        const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = await Token.generateTokens(user);
        // set tokens in cookies

        return done(null, { user, accessToken, refreshToken, accessTokenExp, refreshTokenExp });
      } catch (error) {
        console.error('Google OAuth error:', error);
        return done(error, null);
      }
    },
  ),
);

export default passport;
