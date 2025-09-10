import bcrypt from "bcryptjs";
import User from "../models/User.js";
import jwt from 'jsonwebtoken'
import Chat from "../models/Chat.js";

//Generate JWT
const generateToken = (id) => {
    return jwt.sign({id}, process.env.JWT_SECRET, {
        expiresIn: '30d'
    })
}

// API to register user
export const registerUser = async(req,res) => {
    const {name, email, password } = req.body;

    try {
        const userExists = await User.findOne({email})

        if(userExists){
            return res.json({
                success: false,
                message: "User already exists"
            })
        }

        const user = await User.create({name, email, password})

        const token = generateToken(user._id)
        res.json({success: true, token})
    } catch (error) {
        return res.json({success: false, message: error.message})
    }
}


//API to login user
export const loginUser = async (req,res) => {
    const{email, password} = req.body;
    try {
        const user = await User.findOne({email})
        if(user){
            const isMatch = await bcrypt.compare(password, user.password)

            if(isMatch){
                const token = generateToken(user._id)
                return res.json({success: true, token})
            }
        } 
        return res.json({success: false, message: "Invalid email or password"})
    } catch (error) {
        return res.json({success: false, message: error.message})
    }
}

//API to get user data
export const getUser = async(req,res) => {
    try {
        const user = req.user
        return res.json({success: true, user})
    } catch (error) {
        return res.json({success: false, message: error.message})
    }
}

//API to get published images
export const getPublishedImages = async (req, res) => {
    try {
        // Check if user is authenticated
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized. Please log in.'
            });
        }

        // First, find all chats that have messages
        const chats = await Chat.find({
            'messages': { $exists: true, $not: { $size: 0 } }
        });

        // Process messages manually for better error handling
        const publishedImages = [];
        
        for (const chat of chats) {
            if (!chat.messages || !Array.isArray(chat.messages)) continue;
            
            // Find user for this chat
            const user = await User.findById(chat.userId);
            const userName = user ? user.name : 'Unknown User';
            
            // Filter and collect published images
            chat.messages.forEach(message => {
                if (message.isImage && message.isPublished) {
                    publishedImages.push({
                        imageUrl: message.content,
                        userName: userName
                    });
                }
            });
        }
        
        // Reverse to show newest first
        publishedImages.reverse();
        
        return res.json({
            success: true,
            images: publishedImages
        });
        
    } catch (error) {
        console.error('Error in getPublishedImages:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch published images',
            error: error.message
        });
    }
}