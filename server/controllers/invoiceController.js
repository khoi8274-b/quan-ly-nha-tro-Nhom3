const Invoice = require('../models/Invoice');
const Contract = require('../models/Contract');
const Room = require('../models/Room');

// 1. Lấy danh sách phòng đang có hợp đồng hiệu lực để nhập chỉ số
exports.getRoomsForBilling = async (req, res, next) => {
  try {
    const month = Number(req.query.month);
    const year = Number(req.query.year);
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;

    const contracts = await Contract.find({ isActive: true })
      .populate({ path: 'roomId', populate: { path: 'houseId' } })
      .populate('tenantId', 'fullName');

    const rows = await Promise.all(
      contracts
        .filter((c) => c.roomId)
        .map(async (c) => {
          const room = c.roomId;
          const house = room.houseId || {};
          const [billed, prevInv] = await Promise.all([
            Invoice.findOne({ roomId: room._id, month, year }),
            Invoice.findOne({ roomId: room._id, month: prevMonth, year: prevYear }),
          ]);

          return {
            roomId: room._id,
            roomNumber: room.roomNumber,
            tenantName: c.tenantId?.fullName || 'Khách thuê',
            monthlyRent: c.monthlyRent || room.price || 0,
            electricPrice: house.electricPrice || 3500,
            waterPrice: house.waterPrice || 20000,
            serviceFee: house.serviceFee || 0,
            oldElectric: prevInv ? prevInv.newElectric : 0,
            oldWater: prevInv ? prevInv.newWater : 0,
            alreadyBilled: Boolean(billed),
          };
        })
    );

    res.status(200).json({ data: rows });
  } catch (err) {
    next(err);
  }
};

// 2. Chốt điện nước hàng loạt & Server tự tính tiền
exports.createBulkInvoices = async (req, res, next) => {
  try {
    const { month, year, records } = req.body;
    const rowErrors = {};
    const validDocs = [];

    for (const item of records) {
      const { roomId, oldElectric, newElectric, oldWater, newWater } = item;
      const oldE = Number(oldElectric);
      const newE = Number(newElectric);
      const oldW = Number(oldWater);
      const newW = Number(newWater);
      const errs = [];

      if (newE < oldE || oldE < 0 || newE < 0) errs.push('Chỉ số điện mới phải >= chỉ số cũ.');
      if (newW < oldW || oldW < 0 || newW < 0) errs.push('Chỉ số nước mới phải >= chỉ số cũ.');

      const [contract, existed, room] = await Promise.all([
        Contract.findOne({ roomId, isActive: true }),
        Invoice.findOne({ roomId, month, year }),
        Room.findById(roomId).populate('houseId'),
      ]);

      if (!contract) errs.push('Phòng chưa có hợp đồng hiệu lực.');
      if (existed) errs.push(`Phòng đã có hóa đơn tháng ${month}/${year}.`);

      if (errs.length > 0) {
        rowErrors[roomId] = errs.join(' ');
        continue;
      }

      const house = room.houseId || {};
      const totalAmount =
        (contract.monthlyRent || room.price || 0) +
        (newE - oldE) * (house.electricPrice || 3500) +
        (newW - oldW) * (house.waterPrice || 20000) +
        (house.serviceFee || 0);

      validDocs.push({
        roomId,
        contractId: contract._id,
        month: Number(month),
        year: Number(year),
        oldElectric: oldE,
        newElectric: newE,
        oldWater: oldW,
        newWater: newW,
        totalAmount,
      });
    }

    if (Object.keys(rowErrors).length > 0) {
      return res.status(400).json({ message: 'Vui lòng sửa các dòng báo lỗi.', rowErrors });
    }

    const created = await Invoice.insertMany(validDocs);
    res.status(201).json({ message: `Đã xuất ${created.length} hóa đơn thành công.`, data: created });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Phòng bị trùng hóa đơn trong cùng tháng.' });
    }
    next(err);
  }
};

// 3. Lấy danh sách hóa đơn (Chủ trọ xem hết, Người thuê chỉ xem của mình)
exports.getInvoices = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const filter = {};
    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);

    if (req.user.role === 'tenant') {
      const myContracts = await Contract.find({ tenantId: req.user._id }).select('_id');
      filter.contractId = { $in: myContracts.map((c) => c._id) };
    }

    const invoices = await Invoice.find(filter)
      .populate({ path: 'roomId', select: 'roomNumber houseId', populate: { path: 'houseId' } })
      .populate({
        path: 'contractId',
        select: 'tenantId monthlyRent',
        populate: { path: 'tenantId', select: 'fullName phone' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ data: invoices });
  } catch (err) {
    next(err);
  }
};

// 4. Xem chi tiết hóa đơn (Người thuê xem phòng khác -> trả lỗi 403)
exports.getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate({ path: 'roomId', select: 'roomNumber houseId', populate: { path: 'houseId' } })
      .populate({
        path: 'contractId',
        select: 'tenantId monthlyRent',
        populate: { path: 'tenantId', select: 'fullName phone' },
      });

    if (!invoice) return res.status(404).json({ message: 'Không tìm thấy hóa đơn.' });

    if (
      req.user.role === 'tenant' &&
      invoice.contractId?.tenantId?._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Bạn không có quyền xem hóa đơn của phòng khác.' });
    }

    res.status(200).json({ data: invoice });
  } catch (err) {
    next(err);
  }
};

// 5. Đánh dấu đã thu tiền
exports.markAsPaid = async (req, res, next) => {
  try {
    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { isPaid: true },
      { new: true }
    );
    if (!invoice) return res.status(404).json({ message: 'Không tìm thấy hóa đơn.' });
    res.status(200).json({ message: 'Đã cập nhật trạng thái thu tiền.', data: invoice });
  } catch (err) {
    next(err);
  }
};