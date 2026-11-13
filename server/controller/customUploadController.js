import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";

// The declared mimetype comes from the browser, so also check the real file signature
const looksLikeImage = (buf) => {
    if (!buf || buf.length < 12) return false
    const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    const webp = buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP"
    return jpeg || png || webp
}

const mimeOf = (buf) => (buf[0] === 0xff ? "image/jpeg" : buf[0] === 0x89 ? "image/png" : "image/webp")

// Upload as one ordinary request (data URI) with the folder written into the public id,
// so the stored id always starts with the folder, whatever the Cloudinary folder mode is.
const uploadBuffer = (buffer, folder = "veen/custom-designs") =>
    cloudinary.uploader.upload(`data:${mimeOf(buffer)};base64,${buffer.toString("base64")}`, {
        public_id: `${folder}/${crypto.randomUUID()}`,
        resource_type: "image",
        overwrite: false
    })

// Upload customer design images (up to 3) and return their Cloudinary URLs
const uploadDesignImages = async (req, res) => {
    try {
        const files = req.files || []
        if (files.length === 0) {
            return res.json({ success: false, message: "No images received" })
        }

        for (const file of files) {
            if (!looksLikeImage(file.buffer)) {
                return res.json({ success: false, message: `${file.originalname} is not a valid jpg, png or webp image` })
            }
        }

        const results = await Promise.all(files.map((file) => uploadBuffer(file.buffer)))
        const images = results.map((r) => ({ url: r.secure_url, publicId: r.public_id }))
        return res.json({ success: true, images })
    } catch (error) {
        console.error("uploadDesignImages error:", error)
        return res.json({ success: false, message: "Image upload failed. Please try again." })
    }
}

export { uploadDesignImages, looksLikeImage, uploadBuffer }