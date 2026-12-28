const service = require('./actualUploadService');
exports.save = async (req, res, next) => {
  try {
    const { asOnDate, records, fileName } = req.body;
    res.json(await service.saveSnapshot(String(asOnDate || ''), records, String(fileName || '')));
  } catch (e) {
    if (e.status === 400) return res.status(400).json({ error: e.message });
    next(e);
  }
};
