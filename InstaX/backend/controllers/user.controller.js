import {User} from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import getDataUri from "../utils/dataUri.js";
import cloudinary from "../utils/cloudinary.js";
export const register=async (req, res) => {
  try{
  const { username,email,password } = req.body;
  if(!username || !email || !password){
    return res.status(400).json({ message: "Please provide username, email and password",
        success: false

     });
  };
  const user=await User.findOne( {$or: [{ email }, { username }] } );
    if(user){
        return res.status(400).json({ message: "User already exists",
            success: false
        });
    }
    const hashedPassword=await bcrypt.hash(password,10);
  await User.create({ username,email,password:hashedPassword });
  res.status(201).json({ message: "User registered successfully",
    success: true
  });

}
catch(error){
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Internal server error",
        success: false
     });
}
}
export const login=async (req, res) => {
    try{
        const { email, password } = req.body;
        if(!email ||!password){
            return res.status(400).json({ message: "Please provide email and password",
                success: false
            });
        }
        const user=await User.findOne({ email });
        if(!user){
            return res.status(400).json({ message: "User does not exist",
                success: false
             });
        }
        const isMatch=await bcrypt.compare(password, user.password);
        if(!isMatch){
            return res.status(400).json({ message: "Invalid credentials",
                success: false
            });
        }
        const userData={
            id: user._id,
            username: user.username,
            email: user.email,
            profilePicture: user.profilePicture,
            bio: user.bio,
            followers: user.followers,
            following: user.following,
            posts: user.posts,
            gender: user.gender,
            dateOfBirth: user.dateOfBirth,
            bookmarks: user.bookmarks
        };

        const token=jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
        return res.cookie("token", token, {httpOnly: true,sameSite: "strict",maxAge: 24 * 60 * 60 * 1000 }).status(200).json({ message: `Welcome back ${user.username}`,
            success: true,
            user: userData
        });
    } catch(error){
        console.error("Error logging in user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}
export const logout=async (req, res) => {
    try{
        res.cookie("token",0, { httpOnly: true, sameSite: "strict",maxAge:0}).status(200).json({
            message: "Logged out successfully",
            success: true
        });
    }
    catch(error){
        console.log(error);
        return res.status(500).json({
        message: "Internal server error",
        success: false
    });
    }
}
export const getProfile=async(req,res)=>{
    try{
        const user_id=req.params.id;
        const user=await User.findById(user_id).select("username profilePicture bio followers following posts");
        if(!user){
            return res.status(404).json({ message: "User not found" });
        }
        res.status(200).json({ user });
    }
    catch(error){
        console.error("Error fetching user profile:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}
export const editProfile=async(req,res)=>{
    try{
        const userId=req.id;
        const { bio ,gender } = req.body;
        const profilePicture=req.file;
        let cloudresponse;
        if(profilePicture){
            const fileUri=getDataUri(profilePicture);
            cloudresponse=await cloudinary.uploader.upload(fileUri.content);
        }
        const user=await User.findById(userId);
        if(!user){
            return res.status(404).json({ message: "User not found" });
        }
        if(bio!==undefined){
            user.bio=bio;
        }
        if(gender!==undefined){
            user.gender=gender;
        }
        if(cloudresponse){
            user.profilePicture=cloudresponse.secure_url;
        }
        await user.save();
        const updatedUser=await User.findById(userId).select("username profilePicture bio followers following posts");

        res.status(200).json({ message: "Profile updated successfully", updatedUser});

    }
    catch(error){
        console.error("Error updating user profile:", error);
        res.status(500).json({ message: "Internal server error" });
    }   
}
export const getSuggestedUsers=async(req,res)=>{
    try{
        const userId=req.id;
        const suggestedUsers=await User.find({ _id: { $ne: userId } }).select("-password").limit(20);
        if(!suggestedUsers || suggestedUsers.length===0){
            return res.status(404).json({ message: "No suggested users found" });
        }
        res.status(200).json({ suggestedUsers });
    }
    catch(error){
        console.error("Error fetching suggested users:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
export const followorUnfollowUser=async(req,res)=>{
    try{
        const userId=req.id;
        const targetUserId=req.params.id;
        if(userId===targetUserId){
            return res.status(400).json({ message: "You cannot follow/unfollow yourself" });
        }
       const [user, targetUser] = await Promise.all([
        User.findById(userId),
        User.findById(targetUserId)
        ]);
        if(!user || !targetUser){
            return res.status(404).json({ message: "User not found" });
        }
        const isFollowing=user.following.includes(targetUserId);
        if (isFollowing) {
         user.following.pull(targetUserId);
         targetUser.followers.pull(userId);
       } else {
       user.following.addToSet(targetUserId);
       targetUser.followers.addToSet(userId);
       }

        await Promise.all([user.save(), targetUser.save()]);
        return res.status(200).json({
            message: isFollowing
                ? "Unfollowed successfully"
                : "Followed successfully",
            success: true,
            isFollowing: !isFollowing
        });
    }
    catch(error){
        console.error("Error following/unfollowing user:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};  
