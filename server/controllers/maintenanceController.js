import mongoose from 'mongoose';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';

const VALID_STATUSES = ['Mới', 'Đang xử lý', 'Xong'];

// [POST] /api/maintenances - Người thuê gửi yêu cầu sửa chữa kèm ảnh
export const createMaintenanceRequest = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { title, description, roomId } = req.body;

    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ message: 'Tiêu đề và mô tả không được để trống' });
    }

    const contractQuery = { tenantId: userId, isActive: true };
    if (roomId) {
      if (!mongoose.Types.ObjectId.isValid(roomId)) {
        return res.status(400).json({ message: 'Mã phòng không hợp lệ' });
      }
      contractQuery.roomId = roomId;
    }

    const activeContract = await Contract.findOne(contractQuery);
    if (!activeContract) {
      return res.status(403).json({
        message: 'Bạn không có hợp đồng thuê hiệu lực tại phòng này để gửi yêu cầu sửa chữa',
      });
    }

    const imageUrl = req.file ? `/uploads/maintenances/${req.file.filename}` : '';

    const newRequest = await MaintenanceRequest.create({
      roomId: activeContract.roomId,
      tenantId: userId,
      title: title.trim(),
      description: description.trim(),
      imageUrl,
      status: 'Mới',
    });

    const populatedRequest = await MaintenanceRequest.findById(newRequest._id)
      .populate({
        path: 'roomId',
        select: 'roomNumber houseId',
        populate: { path: 'houseId', select: 'name address' },
      })
      .populate('tenantId', 'fullName phone email');

    return res.status(201).json({
      message: 'Gửi yêu cầu sửa chữa thành công',
      data: populatedRequest,
    });
  } catch (error) {
    next(error);
  }
};

// [GET] /api/maintenances/my-requests - Người thuê xem danh sách yêu cầu của mình
export const getMyMaintenanceRequests = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { status } = req.query;

    const filter = { tenantId: userId };
    if (status && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }

    const requests = await MaintenanceRequest.find(filter)
      .populate({
        path: 'roomId',
        select: 'roomNumber houseId',
        populate: { path: 'houseId', select: 'name' },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      data: requests,
      total: requests.length,
    });
  } catch (error) {
    next(error);
  }
};

// [GET] /api/maintenances - Chủ trọ xem tất cả yêu cầu thuộc các dãy trọ của mình
export const getLandlordMaintenanceRequests = async (req, res, next) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const { status, search = '', page = 1, limit = 10 } = req.query;

    const houses = await BoardingHouse.find({ ownerId }).select('_id');
    const houseIds = houses.map((h) => h._id);
    const rooms = await Room.find({ houseId: { $in: houseIds } }).select('_id');
    const roomIds = rooms.map((r) => r._id);

    const filter = { roomId: { $in: roomIds } };
    if (status && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Math.min(50, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [requests, total] = await Promise.all([
      MaintenanceRequest.find(filter)
        .populate({
          path: 'roomId',
          select: 'roomNumber houseId',
          populate: { path: 'houseId', select: 'name address' },
        })
        .populate('tenantId', 'fullName phone email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      MaintenanceRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      data: requests,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// [PATCH] /api/maintenances/:id/status - Chủ trọ cập nhật trạng thái (Mới -> Đang xử lý -> Xong)
export const updateMaintenanceStatus = async (req, res, next) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'ID yêu cầu không hợp lệ' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Trạng thái phải thuộc: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const request = await MaintenanceRequest.findById(id).populate({
      path: 'roomId',
      populate: { path: 'houseId' },
    });

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu sửa chữa' });
    }

    const houseOwnerId = request.roomId?.houseId?.ownerId?.toString();
    if (houseOwnerId !== ownerId.toString()) {
      return res.status(403).json({
        message: 'Bạn không có quyền cập nhật yêu cầu của dãy trọ khác',
      });
    }

    request.status = status;
    await request.save();

    const updated = await MaintenanceRequest.findById(id)
      .populate({
        path: 'roomId',
        select: 'roomNumber houseId',
        populate: { path: 'houseId', select: 'name' },
      })
      .populate('tenantId', 'fullName phone email');

    return res.status(200).json({
      message: 'Cập nhật trạng thái thành công',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
