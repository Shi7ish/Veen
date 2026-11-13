import userModel from "../models/UserModel.js"
import validator from "validator"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

const createToken = async (id) => {
    return jwt.sign({id},process.env.JWT_SECRET_KEY)
}

// Route for user Login
const loginUser = async (req,res) => {

    try {
        const {email, password} = req.body

        const user = await userModel.findOne({email})
        if (!user) {
            return res.json({success : false, message : "User doesn't exists" })
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (isMatch) {
            const token = await createToken(user._id)
            res.json({success : true, token})
        }else{
            res.json({success : false, message : "Invaild credential"})
        }

    } catch (error) {
        console.log("Error occured");
        res.json({success:false, message : error.message})       
    }
}

// Route for registration
const registerUser = async (req,res) => {

    try {
        const {name, email, password} = req.body
        // If user already exists
        const UserExists = await userModel.findOne({email})

        if (UserExists) {
            return res.json({success : false, message : 'User already exists' })
        }
        // validating email and password
        if (!validator.isEmail(email)) {
            return res.json({success : false, message : 'Enter valid email...' })
        }
        if (password.length < 8) {  
            return res.json({success : false, message : 'Enter valid password' })
        }

        // Hashing user password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const newUser = new userModel({
            name,
            email,
            password : hashedPassword
        })

        const user = await newUser.save()
        // save the user data into the database     
        const token = await createToken(user._id)

        res.json({success : true, token : token})

    } catch (error) {
        console.log("Error occured");
        res.json({success:false, message : error.message})
    }
}

// Route for admin login
const adminLogin = async (req,res) => {

    try {
        const {email, password} = req.body
        if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
            const token = jwt.sign(email+password, process.env.JWT_SECRET_KEY)
            return res.json({success : true , token})
        }else{
            return res.json({success : false, message : "Enter valid admin credentials"})
        }
    } catch (error) {
        console.log(error)
        res.json({success : false, message: error.message})
    }

}

export {loginUser, registerUser, adminLogin}