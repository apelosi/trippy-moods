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
          <meta name="color-scheme" content="light dark">
          <meta name="supported-color-schemes" content="light dark">
          <style>
            @media (prefers-color-scheme: dark) {
              .email-body { background-color: #1a0d2e !important; }
              .email-card { background-color: #251538 !important; }
            }
          </style>
        </head>
        <body class="email-body" style="margin: 0; padding: 0; background-color: #1a0d2e; font-family: 'Segoe UI', Roboto, -apple-system, BlinkMacSystemFont, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #1a0d2e; padding: 48px 20px;">
            <tr>
              <td align="center">
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px;">
                  <tr>
                    <td style="border: 2px solid #FF0096; border-radius: 16px; padding: 0;">
                      <table class="email-card" width="100%" cellpadding="0" cellspacing="0" style="background-color: #251538; border-radius: 14px;">
                        <tr>
                          <td style="padding: 48px 40px;">
                            <!-- Logo/Brand - using solid color for reliability -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding-bottom: 32px;">
                                  <h1 style="margin: 0; font-size: 32px; font-weight: 700; letter-spacing: 0.05em; color: #FF0096;">
                                    ${APP_NAME}
                                  </h1>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Welcome Header -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding-bottom: 24px;">
                                  <h2 style="margin: 0; font-size: 24px; font-weight: 600; color: #FFFFFF; letter-spacing: 0.02em;">
                                    Welcome to the Cosmos
                                  </h2>
                                  <p style="margin: 12px 0 0 0; font-size: 15px; color: #E0D4F7; letter-spacing: 0.02em;">
                                    Your mood tracking journey awaits
                                  </p>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Main Content -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td style="padding: 24px 0;">
                                  <p style="margin: 0; font-size: 16px; line-height: 1.7; color: #FFFFFF; text-align: center;">
                                    One click and you're in. Confirm your email to start tracking your moods with trippy visualizations.
                                  </p>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- CTA Button - solid colors for reliability -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding: 16px 0 32px 0;">
                                  <a href="${confirmUrl}" style="display: inline-block; background-color: #FF0096; color: #FFFFFF; text-decoration: none; padding: 16px 48px; border-radius: 12px; font-weight: 600; font-size: 16px; letter-spacing: 0.03em;">
                                    Confirm Email
                                  </a>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Expiry Notice -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding-top: 8px;">
                                  <p style="margin: 0; font-size: 13px; color: #C4B5D9; line-height: 1.6;">
                                    This link expires in 1 hour. If you didn't sign up, just ignore this message.
                                  </p>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Divider -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td style="padding: 32px 0;">
                                  <div style="height: 1px; background-color: #5A3D7A;"></div>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Footer -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center">
                                  <p style="margin: 0; font-size: 12px; color: #A08FC0; letter-spacing: 0.05em;">
                                    Vibez Ventures
                                  </p>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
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
          <meta name="color-scheme" content="light dark">
          <meta name="supported-color-schemes" content="light dark">
          <style>
            @media (prefers-color-scheme: dark) {
              .email-body { background-color: #1a0d2e !important; }
              .email-card { background-color: #251538 !important; }
            }
          </style>
        </head>
        <body class="email-body" style="margin: 0; padding: 0; background-color: #1a0d2e; font-family: 'Segoe UI', Roboto, -apple-system, BlinkMacSystemFont, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #1a0d2e; padding: 48px 20px;">
            <tr>
              <td align="center">
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px;">
                  <tr>
                    <td style="border: 2px solid #9B59B6; border-radius: 16px; padding: 0;">
                      <table class="email-card" width="100%" cellpadding="0" cellspacing="0" style="background-color: #251538; border-radius: 14px;">
                        <tr>
                          <td style="padding: 48px 40px;">
                            <!-- Logo/Brand - using solid color for reliability -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding-bottom: 32px;">
                                  <h1 style="margin: 0; font-size: 32px; font-weight: 700; letter-spacing: 0.05em; color: #FF0096;">
                                    ${APP_NAME}
                                  </h1>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Header -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding-bottom: 24px;">
                                  <h2 style="margin: 0; font-size: 24px; font-weight: 600; color: #FFFFFF; letter-spacing: 0.02em;">
                                    Password Reset
                                  </h2>
                                  <p style="margin: 12px 0 0 0; font-size: 15px; color: #E0D4F7; letter-spacing: 0.02em;">
                                    Let's get you back in
                                  </p>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Main Content -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td style="padding: 24px 0;">
                                  <p style="margin: 0; font-size: 16px; line-height: 1.7; color: #FFFFFF; text-align: center;">
                                    We received a request to reset your password. Click below to create a new one and continue your cosmic journey.
                                  </p>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- CTA Button - solid color for reliability -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding: 16px 0 32px 0;">
                                  <a href="${resetUrl}" style="display: inline-block; background-color: #9B59B6; color: #FFFFFF; text-decoration: none; padding: 16px 48px; border-radius: 12px; font-weight: 600; font-size: 16px; letter-spacing: 0.03em;">
                                    Reset Password
                                  </a>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Security Notice -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="padding-top: 8px;">
                                  <p style="margin: 0; font-size: 13px; color: #C4B5D9; line-height: 1.6;">
                                    This link expires in 1 hour. If you didn't request this, your password stays the same.
                                  </p>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Divider -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td style="padding: 32px 0;">
                                  <div style="height: 1px; background-color: #5A3D7A;"></div>
                                </td>
                              </tr>
                            </table>
                            
                            <!-- Footer -->
                            <table width="100%" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center">
                                  <p style="margin: 0; font-size: 12px; color: #A08FC0; letter-spacing: 0.05em;">
                                    Vibez Ventures
                                  </p>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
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
