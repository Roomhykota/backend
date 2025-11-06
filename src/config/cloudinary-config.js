import { config } from "dotenv";
import { v2 as Cloudinary } from "cloudinary";
config();
const CLOUDNAME = process.env.CLOUDNAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

// Configure Cloudinary
Cloudinary.config({
  cloud_name: CLOUDNAME,
  api_key: API_KEY,
  api_secret: API_SECRET,
});

export { CLOUDNAME, API_KEY, API_SECRET, Cloudinary };
