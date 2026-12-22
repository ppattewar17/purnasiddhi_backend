import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Store files in uploads/documents folder
        const uploadPath = path.join(__dirname, '../../uploads/documents');
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // Generate unique filename: timestamp-originalname
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

// File filter to accept only specific file types
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('Only images (JPEG, PNG) and documents (PDF, DOC, DOCX) are allowed!'));
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit per file
    },
    fileFilter: fileFilter
});

// Middleware for multiple document uploads
export const uploadDocuments = upload.array('documents', 10); // Max 10 files

// Middleware for single document upload
export const uploadSingleDocument = upload.single('document');

// ---------- Property photos (images only) ----------
export const MAX_PROPERTY_PHOTOS = 10;
const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const photoUpload = multer({
    storage: multer.diskStorage({
        destination: function (req, file, cb) {
            cb(null, path.join(__dirname, '../../uploads/documents'));
        },
        filename: function (req, file, cb) {
            // Random name + safe extension only (never trust the original filename on disk)
            const ext = path.extname(file.originalname).toLowerCase();
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, `photo-${uniqueSuffix}${ext}`);
        }
    }),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB per photo
        files: MAX_PROPERTY_PHOTOS
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (PHOTO_MIME_TYPES.includes(file.mimetype) && PHOTO_EXTENSIONS.includes(ext)) {
            return cb(null, true);
        }
        const err = new Error('Only JPG, PNG or WEBP photos are allowed');
        err.code = 'INVALID_PHOTO_TYPE';
        cb(err);
    }
});

// Accepts up to 10 photos in the "photos" field and turns upload errors into clear 400 responses
export const uploadPropertyPhotos = (req, res, next) => {
    photoUpload.array('photos', MAX_PROPERTY_PHOTOS)(req, res, (err) => {
        if (!err) return next();
        let message = err.message || 'Photo upload failed';
        if (err.code === 'LIMIT_FILE_SIZE') message = 'Each photo must be 5 MB or smaller';
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
            message = `You can upload up to ${MAX_PROPERTY_PHOTOS} photos`;
        }
        return res.status(400).json({ success: false, error: message });
    });
};

export default upload;
