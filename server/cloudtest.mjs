import 'dotenv/config'
import crypto from 'crypto'

const name = process.env.CLOUDINARY_NAME
const key = process.env.CLOUDINARY_API_KEY
const secret = process.env.CLOUDINARY_SECRET_KEY
const url = `https://api.cloudinary.com/v1_1/${name}/image/upload`
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

// Test A: no credentials (same as your curl test)
let r = await fetch(url, { method: 'POST' })
console.log('A) unsigned from Node ->', r.status, (await r.text()).slice(0, 200))

// Test B: a real signed upload, so we can see Cloudinary's actual reply
const timestamp = Math.floor(Date.now() / 1000)
const public_id = 'veen/test-' + timestamp
const signature = crypto.createHash('sha1').update(`public_id=${public_id}&timestamp=${timestamp}${secret}`).digest('hex')
const form = new FormData()
form.append('file', png)
form.append('api_key', key)
form.append('timestamp', String(timestamp))
form.append('public_id', public_id)
form.append('signature', signature)
r = await fetch(url, { method: 'POST', body: form })
console.log('B) signed upload ->', r.status, (await r.text()).slice(0, 400))
