import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { User } from "../models/User.js";
import cloudinary from "../utils/cloudinary.js";
import sharp from "sharp";
export const addnewPost=async(req,res)=>{
    try{
        const { caption } = req.body;
        const userId=req.id;
        const file=req.file;
        if(!file){
            return res.status(400).json({ message: "No file uploaded" });
        }
            const optimizedBuffer = await sharp(file.buffer)
        .rotate()
        .resize({
            width: 1080,
            height: 1080,
            fit: "inside",
            withoutEnlargement: true
        })
        .webp({ quality: 80 })
        .toBuffer();

       const fileUri = `data:image/webp;base64,${optimizedBuffer.toString("base64")}`;

       const cloudresponse = await cloudinary.uploader.upload(fileUri);

        const newPost=new Post({
            caption,
            author: userId,
            image: cloudresponse.secure_url

        });
        await newPost.save();
        await User.findByIdAndUpdate(userId, {
        $addToSet: { posts: newPost._id }
        });
        await newPost.populate("author", "username profilePicture");
        res.status(201).json({ message: "Post created successfully" ,
            post: newPost
        });
    } catch (error) {
        console.error("Error creating post:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
export const getAllPosts=async(req,res)=>{
    try{
        const posts=await Post.find().sort({ createdAt: -1 }).populate("author", "-password").populate({
            path: "comments",
            options: { sort: { createdAt: -1 } },
            populate: {
                path: "author",
                select: "-password"
            }       
        });

        res.status(200).json({ posts });
    } catch (error) {
        console.error("Error fetching posts:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
export const getPostById=async(req,res)=>{
    try{
        const postId=req.params.id;
        const post=await Post.findById(postId).populate("author", "-password").populate({
            path: "comments",
            options: { sort: { createdAt: -1 } },
            populate: {
                path: "author",
                select: "-password"
            }       
        });
        if(!post){
            return res.status(404).json({ message: "Post not found" });
        }
        res.status(200).json({ post });
    }
    catch(error){
        console.error("Error fetching post:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
export const getPostsByUserId=async(req,res)=>{
    try{
        const userId=req.params.id;
         const posts=await Post.find({ author: userId }).sort({ createdAt: -1 }).populate("author", "-password").populate({
            path: "comments",
            options: { sort: { createdAt: -1 } },
            populate: {
                path: "author",
                select: "-password"
            }       
        });
        res.status(200).json({ posts });
    } catch (error) {
        console.error("Error fetching posts:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
export const likeAndUnlikePost=async(req,res)=>{
    try{
        const postId=req.params.id;
        const userId=req.id;
        const post=await Post.findById(postId);
        if(!post){
            return res.status(404).json({ message: "Post not found" });
        }
        const isLiked=post.likes.includes(userId);
        if(isLiked){
            post.likes.pull(userId);
        } else {
            post.likes.addToSet(userId);
        }
        await post.save();
        res.status(200).json({ message: isLiked ? "Post unliked successfully" : "Post liked successfully", isLiked: !isLiked
         ,likesCount: post.likes.length});
    } catch (error) {
        console.error("Error liking/unliking post:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}
export const deletePost=async(req,res)=>{
    try{
        const postId=req.params.id;
        const userId=req.id;
        const post=await Post.findById(postId);
        if(!post){
            return res.status(404).json({ message: "Post not found" });
        }
        if(post.author.toString()!==userId){
            return res.status(403).json({ message: "You are not authorized to delete this post" });
        }
        const imageUrl=post.image;
        if(imageUrl){
            const publicId=imageUrl.split("/").pop().split(".")[0];
            await cloudinary.uploader.destroy(publicId);
        }
        await Post.findByIdAndDelete(postId);
        await User.findByIdAndUpdate(userId, {
            $pull: { posts: postId }
        });
        const comments=post.comments;
        if(comments && comments.length>0){
            await Comment.deleteMany({ _id: { $in: comments } });
        }
        await User.updateMany(
            {bookmarks: postId},
            { $pull: { bookmarks: postId } }
        );
        res.status(200).json({ message: "Post deleted successfully" });
    } catch (error) {
        console.error("Error deleting post:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}
export const bookmarkAndUnbookmarkPost=async(req,res)=>{
    try{
        const postId=req.params.id;
        const userId=req.id;
        const user=await User.findById(userId);
        if(!user){
            return res.status(404).json({ message: "User not found" });
        }
        const post = await Post.exists({ _id: postId });

        if (!post) {
        return res.status(404).json({
        message: "Post not found"
        });
        }
        const isBookmarked=user.bookmarks.includes(postId);
        if(isBookmarked){
            user.bookmarks.pull(postId);
        } else {
            user.bookmarks.addToSet(postId);
        }
        await user.save();
        res.status(200).json({ message: isBookmarked ? "Post unbookmarked successfully" : "Post bookmarked successfully", isBookmarked: !isBookmarked });
    }
    catch(error){
        console.error("Error bookmarking/unbookmarking post:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}
export const addComment=async (req,res)=>{
    try{
    const postId=req.params.id;
    const userId=req.id;
    const user=await User.findById(userId);
    if(!user){
        return res.status(404).json({
            message:"User not found"
        })

    }
    const content=req.body?.content;
    if (typeof content !== "string" || !content.trim()) {
    return res.status(400).json({
        message: "Comment cannot be empty"
    });
    }
    const comment=new Comment({
        content:content.trim(),
        author:userId,
        post:postId
    });
    const p= await Post.findById(postId);
    if (!p) {
    return res.status(404).json({
        message: "Post not found"
    });
}
    const c=await comment.save();
    await c.populate("author","-password");
    p.comments.push(c._id);
    await p.save();


    return res.status(201).json({
        message:"Comment saved successfully",
        comment:c,
    
    })
    }
    catch(error){
        console.error(error);
        return res.status(500).json({
            message:"Internal server error"
        })
    }


}
export const deleteComment=async(req,res)=>{
    try{
    const c_Id=req.params.id;
    const userId=req.id;
    const user=await User.findById(userId);
    if(!user){
        return res.status(404).json({
            message:"User not found"
        })

    }
    
    const comment=await Comment.findById(c_Id);
    if(!comment){
        return res.status(404).json({
            message:"Comment not found"
        })
    }
    const postId=comment.post;
    const post=await Post.findById(postId);
    if(!post){
         return res.status(404).json({
            message:"Post not found"
        })
    }
    if(!comment.author.equals(userId) && !post.author.equals(userId)){
        return res.status(403).json({
            message:"You cannot delete this comment"
        }

        )
    }
    post.comments.pull(c_Id);
    await post.save();
    await Comment.findByIdAndDelete(c_Id);
     return res.status(200).json({
            message:"Comment deleted successfully"
        })
    }
    catch(error){
        console.log(error);
         return res.status(500).json({
            message:"Internal Server error"
        })
    }
}
export const getAllComments=async(req,res)=>{
    try{
    const postId=req.params.id;
    const comments=await Comment.find({post:postId}).populate("author","-password").sort({createdAt:-1});
    return res.status(200).json({
        message:"Comments fetched successfully",
        comments
        

    })
}
catch(error){
        console.log(error);
         return res.status(500).json({
            message:"Internal Server error"
        })
    }
}




    




