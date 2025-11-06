import multer from "multer";
import path from "path";
import fs from "fs";
import { CloudinaryConfig } from "../config/index.js";
import { NODE_ENV } from "../config/server-config.js";

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage: storage });

const uploadToCloudinary = async (filePath, folder) => {
  return new Promise((resolve, reject) => {
    CloudinaryConfig.Cloudinary.uploader.upload(
      filePath,
      { folder: folder },
      (error, result) => {
        fs.unlinkSync(filePath); // Remove file from local storage after upload
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
  });
};

const uploadFilesToCloudinary = async (files, slug) => {
  const folderPath =
    NODE_ENV === "DEV" ? `roomhy-dev/${slug}` : `roomhy/${slug}`;
  const uploadPromises = Array.isArray(files)
    ? files.map((file) => uploadToCloudinary(file.path, folderPath))
    : [uploadToCloudinary(files.path, folderPath)];
  return Promise.all(uploadPromises);
};

const deleteFileFromCloudinary = async (publicId) => {
  return new Promise((resolve, reject) => {
    CloudinaryConfig.Cloudinary.uploader.destroy(publicId, (error, result) => {
      if (error) {
        reject(error);
      } else {
        resolve(result);
      }
    });
  });
};

export { upload, uploadFilesToCloudinary, deleteFileFromCloudinary };
