import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

dotenv.config();

/**
 * Script tạo dữ liệu mẫu để Thành viên 6 test độc lập Dashboard & Yêu cầu sửa chữa.
 * Chạy từ thư mục server: node scripts/seedMember6.js
 */
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/quan_ly_nha_tro';

const runSeed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Đã kết nối MongoDB:', MONGO_URI);

    const db = mongoose.connection.db;
    const passwordHash = await bcrypt.hash('123456', 10);
    const currentYear = new Date().getFullYear();

    // Xóa dữ liệu mẫu cũ (cẩn thận khi dùng chung DB với nhóm)
    await Promise.all([
      db.collection('maintenance_requests').deleteMany({}),
      db.collection('invoices').deleteMany({}),
      db.collection('contracts').deleteMany({}),
      db.collection('rooms').deleteMany({}),
      db.collection('boarding_houses').deleteMany({}),
      db.collection('users').deleteMany({
        email: { $in: ['chutro@demo.com', 'nguoithue1@demo.com', 'nguoithue2@demo.com'] },
      }),
    ]);

    // 1. Tạo Users (1 Chủ trọ + 2 Người thuê)
    const usersRes = await db.collection('users').insertMany([
      {
        fullName: 'Nguyễn Văn Chủ Trọ',
        email: 'chutro@demo.com',
        password: passwordHash,
        phone: '0901234567',
        role: 'landlord',
        createdAt: new Date(),
      },
      {
        fullName: 'Trần Thị Thuê 1',
        email: 'nguoithue1@demo.com',
        password: passwordHash,
        phone: '0912345678',
        role: 'tenant',
        createdAt: new Date(),
      },
      {
        fullName: 'Lê Văn Thuê 2',
        email: 'nguoithue2@demo.com',
        password: passwordHash,
        phone: '0987654321',
        role: 'tenant',
        createdAt: new Date(),
      },
    ]);

    const landlordId = usersRes.insertedIds[0];
    const tenant1Id = usersRes.insertedIds[1];
    const tenant2Id = usersRes.insertedIds[2];

    // 2. Tạo Dãy trọ
    const houseRes = await db.collection('boarding_houses').insertOne({
      name: 'Nhà trọ Ánh Dương - Cơ sở 1',
      address: 'Số 12 ngõ 68 Cầu Giấy, Hà Nội',
      ownerId: landlordId,
      electricPrice: 3800,
      waterPrice: 25000,
      serviceFee: 150000,
      createdAt: new Date(),
    });
    const houseId = houseRes.insertedId;

    // 3. Tạo 4 Phòng trọ đủ 3 trạng thái
    const roomsRes = await db.collection('rooms').insertMany([
      {
        houseId,
        roomNumber: 'P101',
        price: 3500000,
        area: 25,
        status: 'Đang thuê',
        description: 'Phòng khép kín, có ban công',
      },
      {
        houseId,
        roomNumber: 'P102',
        price: 4200000,
        area: 30,
        status: 'Đang thuê',
        description: 'Phòng rộng, đầy đủ điều hòa nóng lạnh',
      },
      {
        houseId,
        roomNumber: 'P201',
        price: 3200000,
        area: 22,
        status: 'Trống',
        description: 'Phòng tầng 2 thoáng mát',
      },
      {
        houseId,
        roomNumber: 'P202',
        price: 3600000,
        area: 26,
        status: 'Đang sửa',
        description: 'Đang sơn lại tường',
      },
    ]);

    const room101Id = roomsRes.insertedIds[0];
    const room102Id = roomsRes.insertedIds[1];

    // 4. Tạo 2 Hợp đồng đang hiệu lực
    const contractsRes = await db.collection('contracts').insertMany([
      {
        roomId: room101Id,
        tenantId: tenant1Id,
        startDate: new Date(`${currentYear}-01-01`),
        endDate: new Date(`${currentYear}-12-31`),
        deposit: 3500000,
        monthlyRent: 3500000,
        isActive: true,
      },
      {
        roomId: room102Id,
        tenantId: tenant2Id,
        startDate: new Date(`${currentYear}-01-01`),
        endDate: new Date(`${currentYear}-12-31`),
        deposit: 4200000,
        monthlyRent: 4200000,
        isActive: true,
      },
    ]);

    const contract1Id = contractsRes.insertedIds[0];
    const contract2Id = contractsRes.insertedIds[1];

    // 5. Tạo Hóa đơn (đã thu nhiều tháng để vẽ biểu đồ + 3 hóa đơn chưa thu để test bảng nợ)
    const invoices = [];
    for (let m = 1; m <= 10; m += 1) {
      invoices.push({
        roomId: room101Id,
        contractId: contract1Id,
        month: m,
        year: currentYear,
        oldElectric: 100 + (m - 1) * 80,
        newElectric: 100 + m * 80,
        oldWater: 10 + (m - 1) * 4,
        newWater: 10 + m * 4,
        totalAmount: 3500000 + 80 * 3800 + 4 * 25000 + 150000,
        isPaid: m <= 9, // Tháng 10 chưa đóng
      });

      invoices.push({
        roomId: room102Id,
        contractId: contract2Id,
        month: m,
        year: currentYear,
        oldElectric: 200 + (m - 1) * 110,
        newElectric: 200 + m * 110,
        oldWater: 20 + (m - 1) * 5,
        newWater: 20 + m * 5,
        totalAmount: 4200000 + 110 * 3800 + 5 * 25000 + 150000,
        isPaid: m <= 8, // Tháng 9 và 10 chưa đóng
      });
    }
    await db.collection('invoices').insertMany(invoices);

    // 6. Tạo Yêu cầu sửa chữa mẫu đủ 3 trạng thái
    await db.collection('maintenance_requests').insertMany([
      {
        roomId: room101Id,
        tenantId: tenant1Id,
        title: 'Vòi sen phòng tắm bị rỉ nước',
        description: 'Vòi sen bị rỉ nước liên tục ở khớp nối, nhờ chủ trọ gọi thợ thay gioăng.',
        imageUrl: '',
        status: 'Mới',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        roomId: room102Id,
        tenantId: tenant2Id,
        title: 'Điều hòa không mát',
        description: 'Bật 20 độ nhưng chỉ có gió nhẹ, có thể cần bơm gas hoặc vệ sinh lưới lọc.',
        imageUrl: '',
        status: 'Đang xử lý',
        createdAt: new Date(Date.now() - 86400000),
        updatedAt: new Date(),
      },
      {
        roomId: room101Id,
        tenantId: tenant1Id,
        title: 'Cháy bóng đèn ban công',
        description: 'Bóng đèn tuýp ngoài ban công bị nhấp nháy rồi tắt hẳn.',
        imageUrl: '',
        status: 'Xong',
        createdAt: new Date(Date.now() - 86400000 * 5),
        updatedAt: new Date(Date.now() - 86400000 * 4),
      },
    ]);

    console.log('Seed dữ liệu Thành viên 6 thành công!');
    console.log('Tài khoản Chủ trọ:   chutro@demo.com / 123456');
    console.log('Tài khoản Người thuê: nguoithue1@demo.com / 123456');
    process.exit(0);
  } catch (err) {
    console.error('Lỗi seed:', err);
    process.exit(1);
  }
};

runSeed();
