export async function sendWhatsApp(input: { to: string; text: string }) {
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return { status: 'SKIPPED' as const, error: 'WHATSAPP_NOT_CONFIGURED' };
  const digits = input.to.replace(/[^\d]/g, '');
  if (!digits) return { status: 'FAILED' as const, error: 'WHATSAPP_NO_PHONE' };
  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: digits.startsWith('968') ? digits : `968${digits}`,
        type: 'text',
        text: { body: input.text },
      }),
    });
    if (!response.ok) {
      const body = await response.text();
      return { status: 'FAILED' as const, error: body.slice(0, 180) };
    }
    return { status: 'SENT' as const };
  } catch (error) {
    return { status: 'FAILED' as const, error: error instanceof Error ? error.message : 'WHATSAPP_FAILED' };
  }
}
