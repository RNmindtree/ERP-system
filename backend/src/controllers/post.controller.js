


import { Post } from "../models/post.model.js";

const createPost = async (req, res) => {
    try {
        const { name, description, age } = req.body;

        if (!name || !description || !age) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        const post = await Post.create({ name, description, age });

        res.status(201).json({ success: true, message: "Post created successfully", post });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};



const getPosts = async (req, res) => {

    try {
        const posts = await Post.find();
        res.status(200).json({ success: true, posts });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}



const updatePost = async (req, res) => {

    try {
if(Object.keys(req.body).length === 0) {
            return res.status(400).json({ success: false, message: "At least one field is required for update" });
        }
        const posts = await Post.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });

        if(!posts) {
            return res.status(404).json({ success: false, message: "Post not found" });
        }
        res.status(200).json({ success: true, posts });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });

    }
}


const deletePost = async (req, res) => {
try{

    const deletedPost = await Post.findByIdAndDelete(req.params.id);

    if(!deletedPost) return res.status(404).json({ success: false, message: "Post not found" });
    res.status(200).json({ success: true, message: "Post deleted successfully", deletedPost });
}catch (error) {
    res.status(500).json({ success: false, message: error.message });
}
}

export { createPost, getPosts, updatePost, deletePost };