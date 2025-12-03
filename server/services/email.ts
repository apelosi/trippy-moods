// Resend Email Service - using Replit's Resend integration
import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return { apiKey: connectionSettings.settings.api_key, fromEmail: connectionSettings.settings.from_email };
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
async function getUncachableResendClient() {
  const { apiKey, fromEmail } = await getCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail
  };
}

const FROM_EMAIL = "noreply@vibez.ventures";
const APP_NAME = "Trippy Moods";

function getBaseUrl(): string {
  // Custom BASE_URL takes priority (for production/custom domains like trippymoods.com)
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }
  // Use REPLIT_DEV_DOMAIN for development environment
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  // Fallback to REPLIT_DOMAINS if available
  if (process.env.REPLIT_DOMAINS) {
    return `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`;
  }
  // Fallback for local development
  return 'http://localhost:5000';
}

export async function sendConfirmationEmail(email: string, token: string): Promise<boolean> {
  try {
    const { client } = await getUncachableResendClient();
    const confirmUrl = `${getBaseUrl()}/confirm-email?token=${token}`;
    
    const { error } = await client.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `Confirm your ${APP_NAME} account`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; background: linear-gradient(135deg, #1a0033 0%, #0d001a 50%, #1a0033 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a0033 0%, #0d001a 50%, #1a0033 100%); padding: 40px 20px;">
            <tr>
              <td align="center">
                <table width="100%" max-width="600" cellpadding="0" cellspacing="0" style="background: rgba(255, 255, 255, 0.05); border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.1); max-width: 600px;">
                  <tr>
                    <td style="padding: 40px;">
                      <h1 style="color: #ff6b9d; font-size: 28px; margin: 0 0 8px 0; text-align: center;">
                        ✨ ${APP_NAME} ✨
                      </h1>
                      <p style="color: rgba(255, 255, 255, 0.7); font-size: 14px; margin: 0 0 32px 0; text-align: center;">
                        Your cosmic mood journey begins
                      </p>
                      
                      <h2 style="color: #ffffff; font-size: 20px; margin: 0 0 16px 0;">
                        Welcome aboard! 🌈
                      </h2>
                      
                      <p style="color: rgba(255, 255, 255, 0.8); font-size: 16px; line-height: 1.6; margin: 0 0 24px 0;">
                        You're just one click away from starting your trippy mood tracking adventure. 
                        Click the button below to confirm your email address.
                      </p>
                      
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td align="center" style="padding: 16px 0;">
                            <a href="${confirmUrl}" style="display: inline-block; background: linear-gradient(135deg, #ff6b9d 0%, #c44569 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                              Confirm My Email
                            </a>
                          </td>
                        </tr>
                      </table>
                      
                      <p style="color: rgba(255, 255, 255, 0.6); font-size: 14px; line-height: 1.6; margin: 24px 0 0 0;">
                        This link expires in 1 hour. If you didn't create an account, you can safely ignore this email.
                      </p>
                      
                      <hr style="border: none; border-top: 1px solid rgba(255, 255, 255, 0.1); margin: 32px 0;" />
                      
                      <p style="color: rgba(255, 255, 255, 0.4); font-size: 12px; margin: 0; text-align: center;">
                        © 2025 Vibez Ventures. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error('Failed to send confirmation email:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error sending confirmation email:', error);
    return false;
  }
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<boolean> {
  try {
    const { client } = await getUncachableResendClient();
    const resetUrl = `${getBaseUrl()}/reset-password?token=${token}`;
    
    const { error } = await client.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `Reset your ${APP_NAME} password`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; background: linear-gradient(135deg, #1a0033 0%, #0d001a 50%, #1a0033 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a0033 0%, #0d001a 50%, #1a0033 100%); padding: 40px 20px;">
            <tr>
              <td align="center">
                <table width="100%" max-width="600" cellpadding="0" cellspacing="0" style="background: rgba(255, 255, 255, 0.05); border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.1); max-width: 600px;">
                  <tr>
                    <td style="padding: 40px;">
                      <h1 style="color: #ff6b9d; font-size: 28px; margin: 0 0 8px 0; text-align: center;">
                        ✨ ${APP_NAME} ✨
                      </h1>
                      <p style="color: rgba(255, 255, 255, 0.7); font-size: 14px; margin: 0 0 32px 0; text-align: center;">
                        Password Reset Request
                      </p>
                      
                      <h2 style="color: #ffffff; font-size: 20px; margin: 0 0 16px 0;">
                        Need a fresh start? 🔐
                      </h2>
                      
                      <p style="color: rgba(255, 255, 255, 0.8); font-size: 16px; line-height: 1.6; margin: 0 0 24px 0;">
                        We received a request to reset your password. Click the button below to create a new one.
                      </p>
                      
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td align="center" style="padding: 16px 0;">
                            <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #ff6b9d 0%, #c44569 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                              Reset My Password
                            </a>
                          </td>
                        </tr>
                      </table>
                      
                      <p style="color: rgba(255, 255, 255, 0.6); font-size: 14px; line-height: 1.6; margin: 24px 0 0 0;">
                        This link expires in 1 hour. If you didn't request a password reset, you can safely ignore this email - your password will remain unchanged.
                      </p>
                      
                      <hr style="border: none; border-top: 1px solid rgba(255, 255, 255, 0.1); margin: 32px 0;" />
                      
                      <p style="color: rgba(255, 255, 255, 0.4); font-size: 12px; margin: 0; text-align: center;">
                        © 2025 Vibez Ventures. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error('Failed to send password reset email:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
}
