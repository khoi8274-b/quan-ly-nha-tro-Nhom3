import mongoose from 'mongoose';
import BoardingHouse from '../models/BoardingHouse.js';
import Room from '../models/Room.js';
import Invoice from '../models/Invoice.js';
import Contract from '../models/Contract.js';
import User from '../models/User.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';

// [GET] /api/dashboard?year=2026 - Thống kê Dashboard cho Chủ trọ bằng Aggregation Pipeline
export const getLandlordDashboard = async (req, res, next) => {
  try {
    const ownerId = new mongoose.Types.ObjectId(req.user._id || req.user.id);
    const selectedYear = Number(req.query.year) || new Date().getFullYear();

    // 1. Lấy danh sách dãy trọ và phòng thuộc chủ trọ hiện tại
    const houses = await BoardingHouse.find({ ownerId }).select('_id name');
    const houseIds = houses.map((h) => h._id);
    const rooms = await Room.find({ houseId: { $in: houseIds } }).select('_id');
    const roomIds = rooms.map((r) => r._id);

    // 2. Aggregation Pipeline: Thống kê số lượng phòng theo trạng thái
    const roomStatsAgg = await Room.aggregate([
      { $match: { houseId: { $in: houseIds } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const roomSummary = {
      totalRooms: roomIds.length,
      availableRooms: 0,
      rentedRooms: 0,
      maintenanceRooms: 0,
    };

    roomStatsAgg.forEach(({ _id, count }) => {
      if (_id === 'Trống') roomSummary.availableRooms = count;
      if (_id === 'Đang thuê') roomSummary.rentedRooms = count;
      if (_id === 'Đang sửa') roomSummary.maintenanceRooms = count;
    });

    // 3. Aggregation Pipeline: Doanh thu theo từng tháng trong năm (hóa đơn đã thu tiền)
    const monthlyRevenueAgg = await Invoice.aggregate([
      {
        $match: {
          roomId: { $in: roomIds },
          year: selectedYear,
          isPaid: true,
        },
      },
      {
        $group: {
          _id: '$month',
          revenue: { $sum: '$totalAmount' },
          paidInvoicesCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          month: '$_id',
          revenue: 1,
          paidInvoicesCount: 1,
        },
      },
      { $sort: { month: 1 } },
    ]);

    const monthlyRevenue = Array.from({ length: 12 }, (_, idx) => {
      const monthNum = idx + 1;
      const found = monthlyRevenueAgg.find((item) => item.month === monthNum);
      return {
        month: monthNum,
        revenue: found ? found.revenue : 0,
        paidInvoicesCount: found ? found.paidInvoicesCount : 0,
      };
    });

    // 4. Aggregation Pipeline: Danh sách phòng đang nợ tiền (isPaid: false)
    const unpaidRoomsAgg = await Invoice.aggregate([
      {
        $match: {
          roomId: { $in: roomIds },
          isPaid: false,
        },
      },
      {
        $lookup: {
          from: Room.collection.name,
          localField: 'roomId',
          foreignField: '_id',
          as: 'room',
        },
      },
      { $unwind: '$room' },
      {
        $lookup: {
          from: BoardingHouse.collection.name,
          localField: 'room.houseId',
          foreignField: '_id',
          as: 'house',
        },
      },
      { $unwind: { path: '$house', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: Contract.collection.name,
          localField: 'contractId',
          foreignField: '_id',
          as: 'contract',
        },
      },
      { $unwind: { path: '$contract', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: User.collection.name,
          localField: 'contract.tenantId',
          foreignField: '_id',
          as: 'tenant',
        },
      },
      { $unwind: { path: '$tenant', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$roomId',
          roomNumber: { $first: '$room.roomNumber' },
          houseName: { $first: '$house.name' },
          tenantName: { $first: '$tenant.fullName' },
          tenantPhone: { $first: '$tenant.phone' },
          totalDebt: { $sum: '$totalAmount' },
          unpaidCount: { $sum: 1 },
          unpaidMonths: {
            $push: {
              invoiceId: '$_id',
              month: '$month',
              year: '$year',
              amount: '$totalAmount',
            },
          },
        },
      },
      { $sort: { totalDebt: -1 } },
    ]);

    // 5. Aggregation Pipeline: Đếm sự cố sửa chữa theo trạng thái
    const maintenanceStatsAgg = await MaintenanceRequest.aggregate([
      { $match: { roomId: { $in: roomIds } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const maintenanceSummary = {
      newCount: 0,
      inProgressCount: 0,
      doneCount: 0,
    };

    maintenanceStatsAgg.forEach(({ _id, count }) => {
      if (_id === 'Mới') maintenanceSummary.newCount = count;
      if (_id === 'Đang xử lý') maintenanceSummary.inProgressCount = count;
      if (_id === 'Xong') maintenanceSummary.doneCount = count;
    });

    return res.status(200).json({
      year: selectedYear,
      roomSummary,
      maintenanceSummary,
      monthlyRevenue,
      unpaidRooms: unpaidRoomsAgg,
    });
  } catch (error) {
    next(error);
  }
};
