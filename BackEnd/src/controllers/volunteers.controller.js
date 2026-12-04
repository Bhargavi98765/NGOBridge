exports.notImplemented = async (req, res) => {
  return res.status(501).json({
    success: false,
    message: "Volunteers controller is not implemented yet"
  });
};