/**
 * Generates a welcome email HTML for new tenants.
 * @param {Object} params
 * @param {string} params.firstName - Tenant's first name
 * @param {string} params.lastName - Tenant's last name
 * @param {string} params.email - Tenant's email address
 * @returns {string} HTML email body
 */
export function welcomeEmail({ firstName, lastName, email }) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Roomhy</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                background-color: #f8f9fa;
            }
            
            .container {
                max-width: 600px;
                margin: 0 auto;
                background-color: #ffffff;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            }
            
            .header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 40px 30px;
                text-align: center;
            }
            
            .header h1 {
                font-size: 28px;
                font-weight: 700;
                margin-bottom: 10px;
                text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            }
            
            .header p {
                font-size: 16px;
                opacity: 0.9;
                font-weight: 300;
            }
            
            .content {
                padding: 40px 30px;
            }
            
            .welcome-message {
                font-size: 18px;
                color: #2c3e50;
                margin-bottom: 25px;
                font-weight: 500;
            }
            
            .features {
                background-color: #f8f9fa;
                border-radius: 8px;
                padding: 25px;
                margin: 25px 0;
            }
            
            .features h3 {
                color: #2c3e50;
                font-size: 20px;
                margin-bottom: 15px;
                font-weight: 600;
            }
            
            .feature-list {
                list-style: none;
            }
            
            .feature-list li {
                padding: 8px 0;
                color: #555;
                position: relative;
                padding-left: 25px;
            }
            
            .feature-list li:before {
                content: "✓";
                position: absolute;
                left: 0;
                color: #27ae60;
                font-weight: bold;
                font-size: 16px;
            }
            
            .cta-section {
                text-align: center;
                margin: 30px 0;
                padding: 25px;
                background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
                border-radius: 8px;
                color: white;
            }
            
            .cta-button {
                display: inline-block;
                background-color: #ffffff;
                color: #f5576c;
                padding: 12px 30px;
                text-decoration: none;
                border-radius: 25px;
                font-weight: 600;
                font-size: 16px;
                margin-top: 15px;
                transition: all 0.3s ease;
                box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
            }
            
            .cta-button:hover {
                transform: translateY(-2px);
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
            }
            
            .footer {
                background-color: #2c3e50;
                color: white;
                padding: 25px 30px;
                text-align: center;
            }
            
            .footer h4 {
                margin-bottom: 10px;
                font-size: 18px;
            }
            
            .social-links {
                margin: 15px 0;
            }
            
            .social-links a {
                color: #ffffff;
                text-decoration: none;
                margin: 0 10px;
                font-weight: 500;
            }
            
            .contact-info {
                font-size: 14px;
                opacity: 0.8;
                margin-top: 15px;
            }
            
            .divider {
                height: 1px;
                background: linear-gradient(90deg, transparent, #ddd, transparent);
                margin: 25px 0;
            }
            
            @media (max-width: 600px) {
                .container {
                    margin: 10px;
                    border-radius: 8px;
                }
                
                .header, .content, .footer {
                    padding: 25px 20px;
                }
                
                .header h1 {
                    font-size: 24px;
                }
                
                .welcome-message {
                    font-size: 16px;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎉 Welcome to Roomhy!</h1>
                <p>Your journey to finding the perfect accommodation starts here</p>
            </div>
            
            <div class="content">
                <div class="welcome-message">
                    Hello ${firstName || 'there'} ${lastName ? lastName : ''}! 👋
                </div>
                
                <p>Welcome to Roomhy - India's premier platform for finding your perfect accommodation! We're thrilled to have you join our community of tenants and property owners.</p>
                
                <div class="features">
                    <h3>🚀 What you can do with Roomhy:</h3>
                    <ul class="feature-list">
                        <li>Browse thousands of verified properties across India</li>
                        <li>Filter by location, budget, and amenities</li>
                        <li>Connect directly with property owners</li>
                        <li>Schedule property visits and viewings</li>
                        <li>Read authentic reviews from other tenants</li>
                        <li>Manage your rental payments securely</li>
                        <li>Get 24/7 customer support</li>
                    </ul>
                </div>
                
                <div class="cta-section">
                    <h3>Ready to find your perfect home?</h3>
                    <p>Start exploring properties in your preferred location and find the accommodation that matches your lifestyle and budget.</p>
                    <a href="${process.env.FRONTEND_HOST_WEB || 'https://roomhy.com'}" class="cta-button">Explore Properties</a>
                </div>
                
                <div class="divider"></div>
                
                <p><strong>💡 Pro Tips:</strong></p>
                <ul class="feature-list">
                    <li>Complete your profile to get better property recommendations</li>
                    <li>Save your favorite properties for easy access</li>
                    <li>Set up alerts for new properties in your preferred areas</li>
                    <li>Read property reviews before making decisions</li>
                </ul>
                
                <p style="margin-top: 25px; color: #666; font-size: 14px;">
                    If you have any questions or need assistance, don't hesitate to reach out to our support team. We're here to help you find your perfect home!
                </p>
            </div>
            
            <div class="footer">
                <h4>🏠 Roomhy</h4>
                <p>Your trusted partner in finding the perfect accommodation</p>
                
                <div class="social-links">
                    <a href="#">Website</a> |
                    <a href="#">Support</a> |
                    <a href="#">Privacy Policy</a> |
                    <a href="#">Terms of Service</a>
                </div>
                
                <div class="contact-info">
                    <p>📧 support@roomhy.com | 📞 +91 1800-ROOMHY</p>
                    <p>📍 Roomhy Technologies Pvt. Ltd.</p>
                </div>
            </div>
        </div>
    </body>
    </html>
  `;
} 