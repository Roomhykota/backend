import express from 'express';
import passport from 'passport';
import { ServerConfig } from '../../config/index.js';
import { Token } from '../../utils/index.js';

const router = express.Router();

router.get('/auth/google', (req, res, next) => {
  const callbackUrl = req.query.callbackUrl;
  return passport.authenticate('google', {
    scope: ['profile', 'email'],
    state: callbackUrl,
  })(req, res, next);
});

// router.get('/auth/google/callback', passport.authenticate('google', { session: false }), (req, res) => {
//   try {
//     if (!req.user) {
//       throw new Error('Authentication failed');
//     }
//     const { accessToken, refreshToken, accessTokenExp, refreshTokenExp } = req.user;
//     const appType = req.headers['x-app-type'] ?? 'web';
//     // setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, appType);

//     const callbackUrl = req.query.state ?? ServerConfig.FRONTEND_HOST_WEB;

//     res.redirect(callbackUrl);
//   } catch (error) {
//     console.error('Google callback error:', error);
//     res.redirect(`${ServerConfig.FRONTEND_HOST_WEB}/auth/error`);
//   }
// });

router.get('/auth/google/callback', passport.authenticate('google', { session: false }), (req, res) => {
  try {
    if (!req.user) {
      throw new Error('Authentication failed');
    }
    const { accessToken, refreshToken, accessTokenExp, refreshTokenExp, user } = req.user;
    const appType = req.headers['x-app-type'] ?? 'web';
    // set tokens in cookies
    Token.setTokensCookies(res, accessToken, refreshToken, accessTokenExp, refreshTokenExp, appType);
    console.log('user', user);
    
    const callbackUrl = req.query.state ?? ServerConfig.FRONTEND_HOST_WEB;
    
    // Redirect to the dedicated callback page with tokens
    const redirectUrl = `${callbackUrl}?accessToken=${accessToken}&refreshToken=${refreshToken}&user=${JSON.stringify(user)}`;
    
    res.redirect(redirectUrl);
  } catch (error) {
    console.error('Google callback error:', error);
    res.redirect(`${ServerConfig.FRONTEND_HOST_WEB}/google-callback?error=auth_failed`);
  }
});

export default router;
