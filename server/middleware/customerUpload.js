import multer from "multer";

// Upload rules for customer design images (reference images / logos).
// Files are kept in memory only (never written to disk) and sent to Cloudinary.
export const MAX_IMAGES = 3
export const MAX_IMAGE_MB = 5
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: MAX_IMAGES },
    fileFilter: (req, file, callback) => {
        if (ALLOWED_TYPES.includes(file.mimetype)) {
            callback(null, true)
        } else {
            callback(new Error("Only jpg, png or webp images are allowed"))
        }
    }
}).array("images", MAX_IMAGES)

// Wraps multer so upload problems come back as the same JSON shape the rest of the API uses
const customerUpload = (req, res, next) => {
    upload(req, res, (err) => {
        if (!err) return next()

        let message = err.message
        if (err.code === "LIMIT_FILE_SIZE") message = `Each image must be under ${MAX_IMAGE_MB} MB`
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
            message = `You can upload up to ${MAX_IMAGES} images`
        }
        return res.json({ success: false, message })
    })
}

export default customerUpload
