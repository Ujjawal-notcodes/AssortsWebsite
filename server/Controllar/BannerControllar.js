const banner = require("../Model/BannerModel");
const fs = require("fs");
const path = require("path");
const { uploadImage, deleteImage } = require("../Cloudnary/Cloudnary");
const {
    getCached,
    setCached,
    invalidateCatalogCache,
} = require("../utils/productCache");

const CACHE_TTL_MS = 120_000;

const createBanner = async (req, res) => {
    try {
        if (!req.file || !req.file.path) {
            return res.status(401).json({
                success: false,
                mess: "File not chosen"
            });
        } else {
            const imgPath = req.file.path
            const url = await uploadImage(imgPath, "banner")
            const data = new banner({ image: url });
            await data.save();
            invalidateCatalogCache();

            res.status(200).json({
                success: true,
                mess: "Banner created"
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            mess: "Internal server error"
        });
    }
};

const getBanner = async (req, res) => {
    try {
        const cacheKey = "banners:all";
        res.set("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
        const cached = getCached(cacheKey);
        if (cached) {
            return res.status(200).json(cached);
        }

        const data = await banner.find().lean();
        if (data) {
            const payload = {
                success: true,
                mess: "Banner found successfully",
                data: data
            };
            setCached(cacheKey, payload, CACHE_TTL_MS);
            res.status(200).json(payload);
        } else {
            res.status(200).json({
                success: true,
                mess: "Banner not found",
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            mess: "Internal server error"
        });
    }
};

const getSingleBanner = async (req, res) => {
    try {
        const cacheKey = `banners:one:${req.params._id}`;
        res.set("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
        const cached = getCached(cacheKey);
        if (cached) {
            return res.status(200).json(cached);
        }

        const data = await banner.findOne({ _id: req.params._id }).lean();
        if (data) {
            const payload = {
                success: true,
                mess: "Banner found successfully",
                data: data
            };
            setCached(cacheKey, payload, CACHE_TTL_MS);
            res.status(200).json(payload);
        } else {
            res.status(200).json({
                success: true,
                mess: "Banner not found",
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            mess: "Internal server error"
        });
    }
};

const deleteBanner = async (req, res) => {
    try {
        const data = await banner.findOne({ _id: req.params._id });
        if (data) {
            await data.deleteOne();
            await deleteImage(data.image)
            invalidateCatalogCache();

            res.status(200).json({
                success: true,
                mess: "Banner deleted successfully",
            });
        } else {
            res.status(200).json({
                success: true,
                mess: "Banner not found",
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            mess: "Internal server error"
        });
    }
};

const updateBanner = async (req, res) => {
    try {
        const data = await banner.findOne({ _id: req.params._id });
        if (data) {
            if (req.file) {
                const imgPath = req.file.path
                const oldImage = data.image;
                const url = await uploadImage(imgPath, "banner")
                data.image = url;
                await data.save();

                if (oldImage) {
                    await deleteImage(oldImage)
                }
                invalidateCatalogCache();

                res.status(200).json({
                    success: true,
                    mess: "Banner updated successfully",
                    data: data
                });
            } else {
                res.status(400).json({
                    success: false,
                    mess: "No image file provided"
                });
            }
        } else {
            res.status(404).json({
                success: false,
                mess: "Banner not found",
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            mess: "Internal server error"
        });
    }
};

module.exports = {
    createBanner,
    getBanner,
    getSingleBanner,
    deleteBanner,
    updateBanner
};
