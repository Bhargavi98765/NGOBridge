exports.notImplemented = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: "Users controller is not implemented yet"
  });
};