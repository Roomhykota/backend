import dotenv from "dotenv";
dotenv.config();
import nodemailer from "nodemailer";

const HOST = process.env.EMAIL_HOST;
const PORT = process.env.EMAIL_PORT;
const USER = process.env.EMAIL_USER;
const PASSWORD = process.env.EMAIL_PASS;

const transporter = nodemailer.createTransport({
  host: HOST,
  port: PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: USER, // Admin Gmail ID
    pass: PASSWORD, // Admin Gmail Password
  },
});

export const EmailConfig = {
  transporter,
  HOST,
  PORT,
  USER,
  PASSWORD,
};

export { transporter, HOST, PORT, USER, PASSWORD };
