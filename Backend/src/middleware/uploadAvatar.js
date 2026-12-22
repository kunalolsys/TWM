import multer from "multer";
import sharp from "sharp";
import path from "path";
import fs from "fs";

const UPLOAD_DIR = path.resolve("uploads/avatars");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Only JPG, PNG, and WebP images are allowed"), false);
};

export const uploadAvatarMulter = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max raw upload
}).single("avatar");

export const compressAndSaveAvatar = async (req, _res, next) => {
  if (!req.file) return next();

  try {
    const filename = `avatar-${Date.now()}-${Math.round(Math.random() * 1e6)}.webp`;
    const filepath = path.join(UPLOAD_DIR, filename);

    await sharp(req.file.buffer)
      .resize(512, 512, { fit: "cover", position: "center" })
      .webp({ quality: 80 })
      .toFile(filepath);

    // Relative path saved in MongoDB User.avatarUrl
    req.savedAvatarUrl = `/api/users/avatar/${filename}`;
    req.savedAvatarFilename = filename;
    next();
  } catch (err) {
    next(err);
  }
};
