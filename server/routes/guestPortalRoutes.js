const express = require('express');
const router = express.Router();
const Room = require('../models/Room'); // Chỉnh lại đường dẫn nếu model Room đặt ở chỗ khác
const Contact = require('../models/Contact');

// 1. Lấy danh sách phòng trống + lọc ($regex, $gte, $lte) + phân trang server-side
router.get('/public/rooms', async (req, res) => {
  try {
    const { search, minPrice, maxPrice, minArea, maxArea } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 6);
    const skip = (page - 1) * limit;

    // Lưu ý: Đổi 'available' khớp với giá trị phòng trống trong model Room của nhóm
    const filter = { status: 'available' };

    if (search && search.trim()) {
      const keyword = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (minArea || maxArea) {
      filter.area = {};
      if (minArea) filter.area.$gte = Number(minArea);
      if (maxArea) filter.area.$lte = Number(maxArea);
    }

    const [rooms, total] = await Promise.all([
      Room.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Room.countDocuments(filter),
    ]);

    res.json({
      data: rooms,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải danh sách phòng', error: err.message });
  }
});

// 2. Khách gửi form liên hệ hỏi thuê phòng
router.post('/public/contacts', async (req, res) => {
  try {
    const { fullName, phone, message, roomId } = req.body;

    if (!fullName || !phone || !message || !roomId) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin.' });
    }

    const contact = await Contact.create({ fullName, phone, message, roomId });
    res.status(201).json({ message: 'Gửi liên hệ thành công!', data: contact });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi gửi liên hệ', error: err.message });
  }
});

// 3. Chủ trọ xem danh sách liên hệ
router.get('/contacts', async (req, res) => {
  try {
    const contacts = await Contact.find()
      .populate('roomId', 'name price area')
      .sort({ createdAt: -1 });
    res.json({ data: contacts });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải danh sách liên hệ', error: err.message });
  }
});

// 4. Chủ trọ cập nhật trạng thái liên hệ (pending <-> contacted)
router.patch('/contacts/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('roomId', 'name price area');

    if (!updated) return res.status(404).json({ message: 'Không tìm thấy liên hệ' });
    res.json({ data: updated });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi cập nhật trạng thái', error: err.message });
  }
});

module.exports = router;
