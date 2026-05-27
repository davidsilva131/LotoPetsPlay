// Edge Function runs in Deno, not Node.js - disable Next.js lint rules
/* eslint-disable */
import { Resend } from 'npm:resend@4.0.0';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'noreply@jdsc.site';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 400 });
  }

  try {
    const payload = await req.json();

    // Extract data from Supabase hook payload
    const user = payload.user;
    const emailData = payload.email_data;

    if (!user?.email || !emailData?.token_hash || !emailData?.email_action_type) {
      throw new Error('Invalid payload structure');
    }

    const supabaseConfirmUrl =
      `${Deno.env.get('SUPABASE_URL')}/auth/v1/verify` +
      `?token=${encodeURIComponent(emailData.token_hash)}` +
      `&type=${encodeURIComponent(emailData.email_action_type)}` +
      `&redirect_to=${encodeURIComponent(emailData.redirect_to || '')}`;

    const emailContent = getEmailContent(emailData.email_action_type, supabaseConfirmUrl);

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [user.email],
      subject: emailContent.subject,
      html: emailContent.html,
    });

    if (error) {
      throw new Error(`Resend error: ${error.message}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Send email hook error:', err);
    return new Response(JSON.stringify({ error: { message: String(err) } }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

function getEmailContent(actionType: string, confirmUrl: string) {
  switch (actionType) {
    case 'signup':
      return {
        subject: 'Confirma tu cuenta - LotoPetsPlay',
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 24px; text-align: center;">
              <h2 style="color: #1e293b; margin-bottom: 16px;">¡Bienvenido a LotoPetsPlay!</h2>
              <p style="color: #475569; margin-bottom: 24px;">Gracias por registrarte. Para activar tu cuenta, confirma tu correo electrónico.</p>
              <a href="${confirmUrl}" style="background-color: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                Confirmar Correo Electrónico
              </a>
              <p style="color: #64748b; font-size: 14px; margin-top: 20px;">Este enlace expirará en 24 horas.</p>
              <p style="color: #94a3b8; font-size: 12px; margin-top: 16px;">Si no creaste esta cuenta, puedes ignorar este correo de forma segura.</p>
            </div>
          </div>
        `,
      };
    case 'recovery':
      return {
        subject: 'Restablece tu contraseña - LotoPetsPlay',
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 24px; text-align: center;">
              <h2 style="color: #1e293b; margin-bottom: 16px;">Restablece tu contraseña</h2>
              <p style="color: #475569; margin-bottom: 24px;">Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
              <a href="${confirmUrl}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                Restablecer Contraseña
              </a>
              <p style="color: #64748b; font-size: 14px; margin-top: 20px;">Este enlace expirará en 1 hora por razones de seguridad.</p>
              <p style="color: #94a3b8; font-size: 12px; margin-top: 16px;">Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
            </div>
          </div>
        `,
      };
    case 'magiclink':
      return {
        subject: 'Tu enlace mágico - LotoPetsPlay',
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 24px; text-align: center;">
              <h2 style="color: #1e293b; margin-bottom: 16px;">Tu enlace mágico</h2>
              <p style="color: #475569; margin-bottom: 24px;">Haz clic en el botón para iniciar sesión en tu cuenta de forma segura.</p>
              <a href="${confirmUrl}" style="background-color: #7c3aed; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                Iniciar Sesión
              </a>
              <p style="color: #64748b; font-size: 14px; margin-top: 20px;">Este enlace expirará en 1 hora.</p>
              <p style="color: #94a3b8; font-size: 12px; margin-top: 16px;">Si no solicitaste este enlace, puedes ignorar este correo de forma segura.</p>
            </div>
          </div>
        `,
      };
    default:
      return {
        subject: 'LotoPetsPlay - Confirmación requerida',
        html: `
          <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <p>Haz clic en el siguiente enlace para continuar:</p>
            <a href="${confirmUrl}">${confirmUrl}</a>
          </div>
        `,
      };
  }
}
