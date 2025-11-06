/**
 * Generates a welcome email HTML for new property owners.
 * @param {Object} params
 * @param {string} params.firstName - Owner's first name
 * @param {string} [params.lastName] - Owner's last name
 * @param {string} params.email - Owner's email address
 * @param {string} params.password - Temporary or chosen password (sent as provided)
 * @param {string} params.propertyName - Name of the created property
 * @param {string} params.propertySlug - Slug of the created property
 * @param {string} params.loginUrl - Absolute URL to login page
 * @param {string} params.dashboardUrl - Absolute URL to owner dashboard
 * @returns {string} HTML email body
 */
export function ownerWelcomeEmail({ firstName, lastName, email, password, propertyName, propertySlug, loginUrl, dashboardUrl }) {
  const safeFirst = firstName || 'there';
  const fullName = `${safeFirst}${lastName ? ' ' + lastName : ''}`;
  const websiteUrl = process.env.FRONTEND_HOST_WEB || 'https://roomhy.com';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Welcome to Roomhy</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f8f9fa; }
        .container { max-width: 680px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; padding: 36px 28px; text-align: center; }
        .header h1 { font-size: 26px; font-weight: 700; margin-bottom: 8px; }
        .content { padding: 32px 28px; }
        .greet { font-size: 18px; color: #2c3e50; margin-bottom: 14px; font-weight: 600; }
        .card { background: #f8f9fa; border-radius: 10px; padding: 18px; margin: 18px 0; }
        .card h3 { margin-bottom: 8px; font-size: 16px; color: #2c3e50; }
        .row { margin: 6px 0; color: #555; }
        .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace; background: #fff; padding: 2px 6px; border-radius: 6px; border: 1px solid #eee; }
        .cta { text-align: center; margin: 26px 0; }
        .btn { display: inline-block; padding: 12px 22px; border-radius: 24px; text-decoration: none; font-weight: 600; transition: all .2s ease; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .btn-primary { background: #7c4dff; color: #fff; }
        .btn-secondary { background: #ffffff; color: #7c4dff; border: 1px solid #e5e7eb; margin-left: 10px; }
        .btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(0,0,0,0.12); }
        .tips { font-size: 14px; color: #666; margin-top: 12px; }
        .divider { height: 1px; background: linear-gradient(90deg, transparent, #e5e7eb, transparent); margin: 22px 0; }
        .footer { background: #2c3e50; color: #fff; padding: 22px 28px; text-align: center; font-size: 13px; }
        .links a { color: #fff; text-decoration: none; margin: 0 8px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to Roomhy, ${safeFirst}! 🎉</h1>
          <p>Your property setup is off to a great start</p>
        </div>
        <div class="content">
          <p class="greet">Hello ${fullName},</p>
          <p>We're excited to let you know that your property <strong>“${propertyName}”</strong> has been created on Roomhy.</p>
          <p>You can now manage listings, upload photos, set prices, and connect with potential tenants.</p>

          <div class="card">
            <h3>Account Credentials</h3>
            <p class="row">Email: <span class="mono">${email}</span></p>
            <p class="row">Password: <span class="mono">${password}</span></p>
            <p class="tips">For your security, please log in and update your password right away.</p>
          </div>

          <div class="card">
            <h3>Quick Links</h3>
            <p class="row"><a href="${websiteUrl}/property/${propertySlug}" target="_blank">View your property page</a></p>
            <p class="row"><a href="${dashboardUrl}" target="_blank">Go to your owner dashboard</a></p>
          </div>

          <div class="cta">
            <a class="btn btn-primary" href="${loginUrl}" target="_blank">Log in</a>
            <a class="btn btn-secondary" href="${dashboardUrl}" target="_blank">Open Dashboard</a>
          </div>

          <div class="divider"></div>
          <p class="tips">Need help? Reply to this email or visit our Help Center. We’re here to support you.</p>
        </div>
        <div class="footer">
          <p>🏠 Roomhy — Empowering Property Owners</p>
          <p class="links"><a href="${websiteUrl}" target="_blank">Website</a> | <a href="#" target="_blank">Support</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
} 