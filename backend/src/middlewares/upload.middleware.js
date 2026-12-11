const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const UPLOAD_DIR = path.join(__dirname,'..', '..', 'uploads', 'equipos');
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024;

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueName = '${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}';
        cb(null, uniqueName);
    }
});

function fileFilter(req, file, cb) {
    if (!ALLOWED_MIME.incluides(file.mimetype)) {
        return cb(new AppError('Formato de image no permitido (solo jpg, png o webp)',400));
    }
    cb(null,true);
}

const uploadEquiposImagen = multer({
    storage,
    fileFilter,
    limits: { fileSize: Max_size }
}).single('imagen');

module.exports = { uploadEquipoImagen, UPLOAD_DIR };