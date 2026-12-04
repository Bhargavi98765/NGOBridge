const mongoose = require("mongoose");
const Video = require("../../models/Video.model");
const NGO = require("../../models/NGO.model");

async function seedVideosIfEmpty() {
  const count = await Video.countDocuments();
  if (count > 0) return;

  const ngos = await NGO.find({ verified: true, verificationStatus: "approved" })
    .limit(3)
    .lean();

  const samples = [
    {
      title: "School Supply Drive Impact",
      description: "A short look at how donations helped students receive new school kits.",
      tags: ["education", "impact"],
      thumb: "🎒",
      views: 1240,
      likes: 188
    },
    {
      title: "Community Health Camp Highlights",
      description: "Doctors and volunteers conducting health screenings in underserved communities.",
      tags: ["healthcare", "camp"],
      thumb: "🩺",
      views: 980,
      likes: 143
    },
    {
      title: "Clean City Green City",
      description: "Volunteers and NGO teams leading a local clean-up and awareness drive.",
      tags: ["environment", "cleanup"],
      thumb: "🌱",
      views: 860,
      likes: 127
    }
  ];

  const docs = samples.map((item, index) => {
    const ngo = ngos[index] || ngos[0] || null;
    return {
      ...item,
      ngoId: ngo?._id || null,
      ngoName: ngo?.name || "NGOBridge"
    };
  });

  await Video.insertMany(docs);
}

// GET /api/videos?q=
exports.getVideos = async (req, res) => {
  try {
    await seedVideosIfEmpty();

    const { q } = req.query;
    let query = Video.find({ isPublished: true });

    if (q && String(q).trim()) {
      query = query.find({
        $text: { $search: String(q).trim() }
      });
    }

    const videos = await query.sort({ createdAt: -1 }).lean();

    return res.json({
      success: true,
      count: videos.length,
      data: videos
    });
  } catch (err) {
    console.error("getVideos error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch videos"
    });
  }
};

// POST /api/videos
// ngo or admin can create
exports.createVideo = async (req, res) => {
  try {
    const { title, description, tags, videoUrl, thumb, ngoId } = req.body || {};

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "title is required"
      });
    }

    let ngoName = "";
    let finalNgoId = null;

    if (ngoId) {
      if (!mongoose.Types.ObjectId.isValid(ngoId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid NGO ID"
        });
      }

      const ngo = await NGO.findById(ngoId).lean();
      if (!ngo) {
        return res.status(404).json({
          success: false,
          message: "NGO not found"
        });
      }

      finalNgoId = ngo._id;
      ngoName = ngo.name || "";
    }

    const doc = await Video.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : "",
      ngoId: finalNgoId,
      ngoName,
      tags: Array.isArray(tags)
        ? tags.map((x) => String(x).trim()).filter(Boolean)
        : String(tags || "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
      videoUrl: videoUrl ? String(videoUrl).trim() : "",
      thumb: thumb ? String(thumb).trim() : "🎬",
      isPublished: true
    });

    return res.status(201).json({
      success: true,
      message: "Video created successfully",
      data: doc
    });
  } catch (err) {
    console.error("createVideo error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to create video"
    });
  }
};