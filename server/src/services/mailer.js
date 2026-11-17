import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  }
  return transporter;
}

export function isMailerConfigured() {
  if ((process.env.NODE_ENV || 'development') === 'test') return false; // never send real mail in tests
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

/*
 * ============================================================================
 *  RupeeSense transactional email shell
 * ============================================================================
 *  Design notes:
 *  - Table-based, inline-styled markup: the only layout method Gmail and
 *    Outlook desktop both render reliably.
 *  - Gradients carry a solid `bgcolor` fallback for Outlook (which drops
 *    linear-gradient). Rounded corners degrade to square there — acceptable.
 *  - Fluid width: the card is width:100% with max-width:480px, digit boxes
 *    are percentage-based, so the whole card scales down on phones without
 *    any media queries.
 *  - Pure HTML/CSS — no scripting, no external images.
 * ============================================================================
 */

// Preheader: hidden preview text in the inbox list.
function preheader(text) {
  return `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${text}</div>`;
}

// Six boxed digits. Percentage widths keep the row intact on mobile.
function codeDigits(code) {
  return String(code)
    .split('')
    .map(
      (d) =>
        `<td style="padding:0 3px;"><div style="width:100%;height:64px;line-height:64px;text-align:center;font-size:30px;font-weight:bold;letter-spacing:2px;color:#0D0D0F;background:#FFFFFF;border:1.5px solid #E7E5EF;border-radius:14px;font-family:Arial,sans-serif;">${d}</div></td>`,
    )
    .join('');
}

// Copyable single-line code chip — tap & hold (mobile) or select & copy (desktop).
function copyChip(code, theme) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="width:100%;max-width:300px;">
<tr><td bgcolor="${theme.copyBg}" style="background-color:${theme.copyBg};border:1.5px dashed ${theme.copyBorder};border-radius:14px;padding:14px 18px;text-align:center;">
  <span style="font-family:'Courier New',Courier,monospace;font-size:24px;font-weight:bold;letter-spacing:7px;color:${theme.copyText};">${code}</span>
</td></tr></table>
<p style="margin:9px 0 0;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7A7590;">
  Tap &amp; hold the code above to copy it, then paste it in the app.
</p>`;
}

// Expiry pill.
function expiryPill(theme) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
<tr><td bgcolor="${theme.pillBg}" style="border-radius:999px;background-color:${theme.pillBg};padding:7px 16px;">
  <span style="font-family:Arial,sans-serif;font-size:12px;font-weight:bold;color:${theme.pillText};">&#9200; Expires in 10 minutes</span>
</td></tr></table>`;
}

function buildCodeEmail({ name, toEmail, code, theme, title, intro, bullets }) {
  const digits = codeDigits(code);
  const list = bullets
    .map(
      (b) =>
        `<tr><td style="padding:5px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>` +
        `<td width="22" valign="top" style="font-family:Arial,sans-serif;font-size:14px;font-weight:bold;color:${theme.accentText};">&#10003;</td>` +
        `<td valign="top" style="font-family:Arial,sans-serif;font-size:13.5px;line-height:21px;color:#3B3646;">${b}</td>` +
        `</tr></table></td></tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${title}</title></head>
<body style="margin:0;padding:0;background-color:#F4F3F8;-webkit-text-size-adjust:100%;">
${preheader(`${code} — your RupeeSense ${theme.kind} code. It expires in 10 minutes.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F4F3F8;">
<tr><td align="center" style="padding:32px 12px;">

  <!-- ===== Card ===== -->
  <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px;background-color:#FFFFFF;border:1px solid #E7E5EF;border-radius:20px;overflow:hidden;">

    <!-- Banner: gradient with solid Outlook fallback -->
    <tr><td bgcolor="${theme.bannerFallback}" background="${theme.bannerGradient}" style="background-color:${theme.bannerFallback};padding:30px 28px 26px;text-align:center;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
        <tr>
          <td width="52" height="52" bgcolor="${theme.badgeBg}" style="background-color:${theme.badgeBg};border-radius:16px;text-align:center;vertical-align:middle;">
            <span style="font-family:Arial,sans-serif;font-size:26px;font-weight:bold;color:#FFFFFF;">${theme.badge}</span>
          </td>
        </tr>
      </table>
      <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:19px;font-weight:bold;color:#FFFFFF;">RupeeSense</p>
      <p style="margin:4px 0 0;font-family:Arial,sans-serif;font-size:13px;color:${theme.bannerSubText};">${theme.bannerSub}</p>
    </td></tr>

    <!-- Intro -->
    <tr><td style="padding:30px 32px 0;font-family:Arial,sans-serif;">
      <p style="margin:0 0 8px;font-size:21px;font-weight:bold;color:#0D0D0F;">Hi ${name},</p>
      <p style="margin:0;font-size:14.5px;line-height:23px;color:#3B3646;">${intro}</p>
    </td></tr>

    <!-- Code -->
    <tr><td style="padding:22px 20px 8px;">
      <p style="margin:0 0 12px;text-align:center;font-family:Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;color:#7A7590;">${theme.codeLabel}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="width:100%;max-width:336px;">
        <tr>${digits}</tr>
      </table>
    </td></tr>

    <!-- Expiry pill -->
    <tr><td align="center" style="padding:14px 20px 6px;">${expiryPill(theme)}</td></tr>

    <!-- Copy chip -->
    <tr><td align="center" style="padding:10px 24px 4px;">${copyChip(code, theme)}</td></tr>

    <!-- What happens next -->
    <tr><td style="padding:24px 32px 6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${theme.panelBg};border:1px solid ${theme.panelBorder};border-radius:14px;">
        <tr><td style="padding:16px 18px 14px;">
          <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:${theme.accentText};">${theme.panelTitle}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${list}</table>
        </td></tr>
      </table>
    </td></tr>

    <!-- Security note -->
    <tr><td style="padding:16px 32px 0;">
      <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:19px;color:#7A7590;">
        <strong style="color:#3B3646;">Never share this code.</strong> RupeeSense staff will never ask for it. If you didn&apos;t request this email, you can safely ignore it — nothing will change on your account.
      </p>
    </td></tr>

    <!-- Footer -->
    <tr><td style="padding:22px 32px 26px;border-top:1px solid #F1F0F5;">
      <p style="margin:0;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7A7590;">
        Sent to <strong style="color:#3B3646;">${toEmail}</strong> because an account action was requested.
      </p>
      <p style="margin:6px 0 0;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7A7590;">
        &#169; RupeeSense &middot; Your daily money coach &middot; Built with React &middot; Node.js &middot; MongoDB
      </p>
    </td></tr>
  </table>

</td></tr>
</table>
</body>
</html>`;
}

function plainText({ name, code, kind, intro, bullets }) {
  return [
    `Hi ${name},`,
    '',
    intro,
    '',
    `Your ${kind} code: ${code}`,
    'Expires in 10 minutes.',
    '',
    ...bullets.map((b) => `- ${b}`),
    '',
    'Never share this code. If you did not request this email, you can safely ignore it.',
    '',
    '— RupeeSense, your daily money coach',
  ].join('\n');
}

async function sendCodeEmail(kind, toEmail, name, code, theme, meta) {
  if (!isMailerConfigured()) {
    console.log(`[mailer] SMTP not configured — ${kind} code for ${toEmail}: ${code}`);
    return { delivered: false, code };
  }
  const info = await getTransporter().sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject: `${code} is your RupeeSense ${kind} code`,
    text: plainText({ name, code, kind, ...meta }),
    html: buildCodeEmail({ name, toEmail, code, theme, ...meta }),
  });
  console.log(`[mailer] ${kind} code email sent to ${toEmail} (id: ${info.messageId})`);
  return { delivered: true, code };
}

export function sendVerificationCode(toEmail, name, code) {
  const meta = {
    title: 'Verify your email · RupeeSense',
    intro: 'One last step! Enter this code to verify your email and unlock your daily allowance — your safe-to-spend number, every morning.',
    bullets: [
      'Your account stays private until verified.',
      'After this, sign in with your email and password any time.',
      'The code works only once, on the verification screen.',
    ],
  };
  return sendCodeEmail('verification', toEmail, name, code, {
    kind: 'verification',
    // Vibrant Hero-61 violet banner
    bannerFallback: '#6A00F4',
    bannerGradient: 'linear-gradient(135deg, #6A00F4 0%, #9B3DFF 60%, #B18BFF 100%)',
    bannerSubText: '#E9DEFF',
    bannerSub: 'Email verification',
    badgeBg: 'rgba(255,255,255,0.18)',
    badge: '&#8377;',
    codeLabel: 'Your verification code',
    pillBg: '#F5F0FF',
    pillText: '#46009E',
    copyBg: '#F5F0FF',
    copyBorder: '#D9C2FF',
    copyText: '#46009E',
    panelBg: '#F5F0FF',
    panelBorder: '#E4D9FF',
    panelTitle: 'What happens next',
    accentText: '#6A00F4',
  }, meta);
}

export function sendPasswordResetCode(toEmail, name, code) {
  const meta = {
    title: 'Reset your password · RupeeSense',
    intro: 'Forgot your password? It happens. Enter this code, pick a new password, and get straight back to your money day.',
    bullets: [
      'Use the code together with your new password on the reset screen.',
      'Your old password stops working the moment the reset completes.',
      'If this wasn\'t you, ignore this email — your password stays unchanged.',
    ],
  };
  return sendCodeEmail('password reset', toEmail, name, code, {
    kind: 'password reset',
    // Distinct dark ink → violet-cyan banner (matches the auth-page Ribbon Glow)
    bannerFallback: '#2B0060',
    bannerGradient: 'linear-gradient(135deg, #0B0A10 0%, #2B0060 55%, #2FD3F2 160%)',
    bannerSubText: '#9BD9FF',
    bannerSub: 'Password reset',
    badgeBg: 'rgba(255,255,255,0.14)',
    badge: '&#8635;',
    codeLabel: 'Your reset code',
    pillBg: '#E8F9FD',
    pillText: '#075A6B',
    copyBg: '#E8F9FD',
    copyBorder: '#9BD9FF',
    copyText: '#075A6B',
    panelBg: '#E8F9FD',
    panelBorder: '#BFE9F5',
    panelTitle: 'Good to know',
    accentText: '#075A6B',
  }, meta);
}

/*
 * ============================================================================
 *  Welcome email — sent once, right after the account becomes active
 * ============================================================================
 */

// One numbered "how it works" step.
function welcomeStep(num, title, body) {
  return `<tr><td style="padding:6px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>` +
    `<td width="34" valign="top"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>` +
    `<td width="24" height="24" bgcolor="#6A00F4" style="border-radius:8px;text-align:center;vertical-align:middle;">` +
    `<span style="font-family:Arial,sans-serif;font-size:12px;font-weight:bold;color:#FFFFFF;">${num}</span></td></tr></table></td>` +
    `<td valign="top" style="font-family:Arial,sans-serif;padding-left:8px;">` +
    `<p style="margin:0;font-size:13.5px;font-weight:bold;color:#0D0D0F;">${title}</p>` +
    `<p style="margin:2px 0 0;font-size:13px;line-height:20px;color:#3B3646;">${body}</p>` +
    `</td></tr></table></td></tr>`;
}

function buildWelcomeEmail(name, toEmail) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Welcome to RupeeSense</title></head>
<body style="margin:0;padding:0;background-color:#F4F3F8;-webkit-text-size-adjust:100%;">
${preheader(`Welcome to RupeeSense, ${name} — your daily money coach is ready.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F4F3F8;">
<tr><td align="center" style="padding:32px 12px;">

  <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px;background-color:#FFFFFF;border:1px solid #E7E5EF;border-radius:20px;overflow:hidden;">

    <!-- Banner -->
    <tr><td bgcolor="#6A00F4" background="linear-gradient(135deg, #6A00F4 0%, #9B3DFF 60%, #B18BFF 100%)" style="background-color:#6A00F4;padding:30px 28px 26px;text-align:center;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
        <tr>
          <td width="52" height="52" bgcolor="rgba(255,255,255,0.18)" style="background-color:#8A2BF7;border-radius:16px;text-align:center;vertical-align:middle;">
            <span style="font-family:Arial,sans-serif;font-size:26px;font-weight:bold;color:#FFFFFF;">&#8377;</span>
          </td>
        </tr>
      </table>
      <p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:21px;font-weight:bold;color:#FFFFFF;">Welcome to RupeeSense!</p>
      <p style="margin:4px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#E9DEFF;">Your daily money coach &middot; Account ready</p>
    </td></tr>

    <!-- Intro -->
    <tr><td style="padding:30px 32px 0;font-family:Arial,sans-serif;">
      <p style="margin:0 0 8px;font-size:21px;font-weight:bold;color:#0D0D0F;">Hi ${name},</p>
      <p style="margin:0;font-size:14.5px;line-height:23px;color:#3B3646;">
        Your account is verified and ready to go. RupeeSense turns your monthly income into one simple,
        safe-to-spend number every morning — so you always know exactly how much is left for today.
      </p>
    </td></tr>

    <!-- What RupeeSense does -->
    <tr><td style="padding:22px 32px 6px;">
      <p style="margin:0 0 10px;font-family:Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:#6A00F4;">What you can do</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${welcomeStep(1, 'Daily Money Plan', 'Set your monthly income and budget cycle — we compute a fair daily allowance and track it against every expense.')}
        ${welcomeStep(2, 'Simple &amp; Smart modes', 'Keep it basic, or subtract fixed commitments and planned savings first for a smarter allowance.')}
        ${welcomeStep(3, 'Track every rupee', 'Log income and expenses by category — UPI, card or cash — with a clean balance that updates instantly.')}
        ${welcomeStep(4, 'Insights &amp; AI assistant', 'Category breakdowns, cycle analytics, nightly summaries and an AI that answers questions about your money.')}
      </table>
    </td></tr>

    <!-- Get started panel -->
    <tr><td style="padding:18px 32px 6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F0FF;border:1px solid #E4D9FF;border-radius:14px;">
        <tr><td style="padding:16px 18px 14px;">
          <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:#6A00F4;">Get started in 2 minutes</p>
          <p style="margin:0;font-family:Arial,sans-serif;font-size:13.5px;line-height:21px;color:#3B3646;">
            Open <strong>Settings &rarr; Daily Money Plan</strong>, enter your monthly income and cycle length, and save.
            Your daily allowance appears on the dashboard right away.
          </p>
        </td></tr>
      </table>
    </td></tr>

    <!-- Security note -->
    <tr><td style="padding:16px 32px 0;">
      <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:19px;color:#7A7590;">
        <strong style="color:#3B3646;">Your data stays yours.</strong> Sign in with your email and password any time.
        We will never ask for your password — and this is the only welcome email you will get.
      </p>
    </td></tr>

    <!-- Footer -->
    <tr><td style="padding:22px 32px 26px;border-top:1px solid #F1F0F5;">
      <p style="margin:0;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7A7590;">
        Sent to <strong style="color:#3B3646;">${toEmail}</strong> because you just created a RupeeSense account.
      </p>
      <p style="margin:6px 0 0;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7A7590;">
        &#169; RupeeSense &middot; Your daily money coach &middot; Built with React &middot; Node.js &middot; MongoDB
      </p>
    </td></tr>
  </table>

</td></tr>
</table>
</body>
</html>`;
}

function welcomePlainText(name) {
  return [
    `Hi ${name},`,
    '',
    'Welcome to RupeeSense — your daily money coach!',
    'Your account is verified and ready to go. RupeeSense turns your monthly income into one simple, safe-to-spend number every morning.',
    '',
    'What you can do:',
    '1. Daily Money Plan — a fair daily allowance computed from your monthly income and budget cycle.',
    '2. Simple & Smart modes — keep it basic, or subtract fixed commitments and planned savings first.',
    '3. Track every rupee — log income and expenses by category, with an instant-updating balance.',
    '4. Insights & AI assistant — category breakdowns, cycle analytics, nightly summaries and money Q&A.',
    '',
    'Get started in 2 minutes: open Settings → Daily Money Plan, enter your monthly income and cycle length, and save.',
    '',
    'Your data stays yours. We will never ask for your password.',
    '',
    '— RupeeSense, your daily money coach',
  ].join('\n');
}

export async function sendWelcomeEmail(toEmail, name) {
  if (!isMailerConfigured()) {
    console.log(`[mailer] SMTP not configured — welcome email for ${toEmail} skipped`);
    return { delivered: false };
  }
  const info = await getTransporter().sendMail({
    from: config.smtp.from,
    to: toEmail,
    subject: 'Welcome to RupeeSense — your daily money coach',
    text: welcomePlainText(name),
    html: buildWelcomeEmail(name, toEmail),
  });
  console.log(`[mailer] welcome email sent to ${toEmail} (id: ${info.messageId})`);
  return { delivered: true };
}
