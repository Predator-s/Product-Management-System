import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { HttpError } from './errorHandler';

const IMAGES_DIR = path.resolve(__dirname, '../../uploads/images');
const TMP_DIR = path.resolve(__dirname, '../../uploads/tmp');
fs.mkdirSync(IMAGES_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, IMAGES_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safe = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safe);
  },
});

export const uploadImage = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|gif|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new HttpError(422, 'Only PNG, JPG, GIF or WEBP images are allowed'));
  },
}).single('image');

const csvStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TMP_DIR),
  filename: (_req, file, cb) => {
    const safe = `${Date.now()}-${Math.round(Math.random() * 1e9)}.csv`;
    cb(null, safe);
  },
});

export const uploadCsv = multer({
  storage: csvStorage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB
  fileFilter: (_req, file, cb) => {
    if (/csv|text\/plain|application\/vnd\.ms-excel/.test(file.mimetype) || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new HttpError(422, 'Only .csv files are allowed'));
    }
  },
}).single('file');
