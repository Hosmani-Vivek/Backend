const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // Create a Transporter
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  // Define mail options
  const mailoptions = {
    from: 'vivek <movi@admin.com>',
    to: options.email,
    subject: options.subject,
    text: options.message,
  };

  // Actually send mail
  await transporter.sendMail(mailoptions);
};

module.exports = sendEmail;
