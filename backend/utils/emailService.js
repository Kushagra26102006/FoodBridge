const resend = require('../lib/resend');

/**
 * Send booking confirmation email to donor when their food is claimed/booked
 */
const sendBookingConfirmationEmail = async ({
  donorEmail,
  donorName,
  foodTitle,
  servings,
  foodType,
  ngoName,
  bookingDate,
  estimatedPickupTime,
  pickupAddress,
  volunteerNotes
}) => {
  try {
    if (!donorEmail) {
      console.log('⚠️ [EmailService] No donor email provided, skipping email notification');
      return { success: false, reason: 'No donor email' };
    }

    const formattedDate = new Date(bookingDate || Date.now()).toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'short'
    });

    const pickupStr = pickupAddress 
      ? `${pickupAddress.street || ''}, ${pickupAddress.city || ''} - ${pickupAddress.zipCode || ''}`.replace(/^,\s*|,\s*$/g, '')
      : 'Standard Donor Location';

    const htmlContent = `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #FF6B35 0%, #F7931E 100%); padding: 30px 20px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">🌉 FoodBridge</h1>
          <p style="margin: 8px 0 0; font-size: 16px; opacity: 0.95;">Zero Waste Food Rescue Platform</p>
        </div>
        
        <div style="padding: 32px 28px; color: #2d3748; line-height: 1.6;">
          <h2 style="color: #1a202c; font-size: 20px; margin-top: 0;">Hello ${donorName || 'Generous Donor'}, 👋</h2>
          <p style="font-size: 15px; color: #4a5568;">
            Great news! Your surplus food donation has been booked by a registered community organization!
          </p>
          
          <div style="background: #f7fafc; border-left: 4px solid #FF6B35; border-radius: 6px; padding: 18px 20px; margin: 24px 0;">
            <h3 style="margin: 0 0 12px; color: #2b6cb0; font-size: 16px;">📦 Booking Details</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; color: #718096; width: 40%;">Food Item:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #1a202c;">${foodTitle}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #718096;">Quantity / Servings:</td>
                <td style="padding: 6px 0; font-weight: 600; color: #1a202c;">${servings || '1'} servings (${foodType || 'prepared'})</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #718096;">Booked By (NGO):</td>
                <td style="padding: 6px 0; font-weight: 600; color: #2b6cb0;">${ngoName || 'Community Volunteer'}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #718096;">Booking Time:</td>
                <td style="padding: 6px 0; color: #1a202c;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #718096;">Est. Pickup:</td>
                <td style="padding: 6px 0; color: #1a202c;">${estimatedPickupTime ? new Date(estimatedPickupTime).toLocaleString() : 'Within 2 hours'}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #718096;">Pickup Address:</td>
                <td style="padding: 6px 0; color: #1a202c;">${pickupStr}</td>
              </tr>
              ${volunteerNotes ? `
              <tr>
                <td style="padding: 6px 0; color: #718096;">Pickup Note:</td>
                <td style="padding: 6px 0; color: #4a5568; font-style: italic;">"${volunteerNotes}"</td>
              </tr>
              ` : ''}
            </table>
          </div>

          <div style="background: #ebf8ff; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
            <p style="margin: 0; font-size: 14px; color: #2b6cb0; font-weight: 500;">
              🌱 Thank you for preventing food waste and nourishing people in need!
            </p>
          </div>
        </div>

        <div style="background: #edf2f7; padding: 18px; text-align: center; font-size: 12px; color: #718096; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0;">FoodBridge Zero-Waste Initiative • Connecting Surplus Food with Communities</p>
        </div>
      </div>
    `;

    // Send via Resend
    const result = await resend.emails.send({
      from: 'FoodBridge <onboarding@resend.dev>',
      to: donorEmail,
      subject: 'Your Food Donation Has Been Booked! 🎉',
      html: htmlContent
    });

    console.log('✅ [EmailService] Resend booking confirmation email sent successfully:', result);
    return { success: true, data: result };
  } catch (error) {
    console.error('⚠️ [EmailService] Failed to send booking email via Resend:', error.message || error);
    // Non-blocking: return error info without throwing
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendBookingConfirmationEmail
};
