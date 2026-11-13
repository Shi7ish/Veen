// Small in-memory rate limiter for the public size-sheet routes.
// Keeps one counter per IP address and per time window.
// Behind a proxy (Render, Vercel, Nginx) set app.set('trust proxy', 1) in server.js
// so req.ip is the visitor's address and not the proxy's.
export const rateLimit = ({ windowMs, max }) => {
    const hits = new Map()
    return (req, res, next) => {
        const now = Date.now()
        if (hits.size > 5000) {
            for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key)
        }
        const key = req.ip || 'unknown'
        const entry = hits.get(key)
        if (!entry || entry.resetAt <= now) {
            hits.set(key, { count: 1, resetAt: now + windowMs })
            return next()
        }
        entry.count += 1
        if (entry.count > max) {
            return res.json({ success: false, message: 'Too many requests. Please wait a few minutes and try again.' })
        }
        next()
    }
}
