/**
 * Core SMS dispatcher supporting Twilio, Fast2SMS, Textbelt, or local SMS Gateway Simulator.
 */
const dispatchSMS = async (phone, message) => {
  const cleanPhone = (phone || '').trim();
  if (!cleanPhone) {
    return {
      sent: false,
      phone: '',
      message: 'No phone number provided for SMS notification.',
      provider: 'None',
      sid: '',
      simulated: false,
    };
  }

  // 1. Twilio REST API (if configured)
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER;

  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const body = new URLSearchParams({
        To: cleanPhone,
        From: twilioFrom,
        Body: message,
      });

      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        }
      );

      const data = await res.json();
      if (res.ok) {
        return {
          sent: true,
          phone: cleanPhone,
          message,
          provider: 'Twilio SMS (Live)',
          sid: data.sid || `TW_${Date.now()}`,
          simulated: false,
        };
      }
      console.error('Twilio SMS error:', data);
      return {
        sent: false,
        phone: cleanPhone,
        message: data.message || 'Twilio SMS delivery failed',
        provider: 'Twilio SMS',
        sid: '',
        simulated: false,
        error: data.message,
      };
    } catch (err) {
      console.error('Twilio request failed:', err.message);
    }
  }

  // 2. Fast2SMS API (India - if configured)
  const fast2smsKey = process.env.FAST2SMS_API_KEY;
  if (fast2smsKey) {
    try {
      const digitsOnly = cleanPhone.replace(/\D/g, '').slice(-10);
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2smsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          message,
          language: 'english',
          flash: 0,
          numbers: digitsOnly,
        }),
      });
      const data = await res.json();
      if (data.return) {
        return {
          sent: true,
          phone: cleanPhone,
          message,
          provider: 'Fast2SMS (Live)',
          sid: data.request_id || `F2S_${Date.now()}`,
          simulated: false,
        };
      }
      console.error('Fast2SMS error:', data);
      return {
        sent: false,
        phone: cleanPhone,
        message: data.message || 'Fast2SMS delivery failed',
        provider: 'Fast2SMS',
        sid: '',
        simulated: false,
        error: data.message,
      };
    } catch (err) {
      console.error('Fast2SMS request failed:', err.message);
    }
  }

  // 3. Textbelt API (if configured)
  const textbeltKey = process.env.TEXTBELT_API_KEY;
  if (textbeltKey) {
    try {
      const res = await fetch('https://textbelt.com/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanPhone,
          message,
          key: textbeltKey,
        }),
      });
      const data = await res.json();
      if (data.success) {
        return {
          sent: true,
          phone: cleanPhone,
          message,
          provider: 'Textbelt SMS (Live)',
          sid: String(data.textId || `TB_${Date.now()}`),
          simulated: false,
        };
      }
      console.error('Textbelt error:', data);
      return {
        sent: false,
        phone: cleanPhone,
        message: data.error || 'Textbelt delivery failed',
        provider: 'Textbelt',
        sid: '',
        simulated: false,
        error: data.error,
      };
    } catch (err) {
      console.error('Textbelt request failed:', err.message);
    }
  }

  // 4. Local SMS Gateway Simulator (when no live carrier API keys are configured)
  const simSid = `SMS_SIM_${Date.now()}`;
  console.log(`\n[SMS DISPATCHED -> ${cleanPhone}] (${simSid})\n${message}\n`);
  return {
    sent: true,
    phone: cleanPhone,
    message,
    provider: 'MediCare SMS Gateway (Simulated)',
    sid: simSid,
    simulated: true,
  };
};

export const sendSmsVerificationPin = async (phone, otp) => {
  const message = `MediCare Pro: Your SMS verification OTP is ${otp}. Valid for 5 minutes. Do not share this code.`;
  return dispatchSMS(phone, message);
};

export const sendAppointmentConfirmationSMS = async ({
  phone,
  patientName,
  doctorName,
  specialization,
  appointmentDate,
  timeSlot,
  amount,
  paymentId,
}) => {
  const message = `MediCare Pro: Hi ${patientName}, your ${specialization} appointment with ${doctorName} on ${appointmentDate} at ${timeSlot} is CONFIRMED. Paid Rs.${amount} via Razorpay (Ref: ${paymentId}).`;
  return dispatchSMS(phone, message);
};
