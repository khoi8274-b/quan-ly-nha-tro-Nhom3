import React from 'react';

const formatVND = (n) => (n || 0).toLocaleString('vi-VN') + ' đ';

const InvoiceTable = ({ invoices, isLandlord, onViewDetail, onMarkPaid }) => {
  if (!invoices.length) return <p className="inv-empty">Chưa có hóa đơn nào trong kỳ này.</p>;

  return (
    <div className="inv-table-wrap">
      <table className="inv-table">
        <thead>
          <tr>
            <th>Kỳ</th>
            <th>Phòng</th>
            {isLandlord && <th>Người thuê</th>}
            <th>Điện / Nước dùng</th>
            <th>Tổng tiền</th>
            <th>Trạng thái</th>
            <th>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv._id}>
              <td>{inv.month}/{inv.year}</td>
              <td><strong>{inv.roomId?.roomNumber}</strong></td>
              {isLandlord && <td>{inv.contractId?.tenantId?.fullName}</td>}
              <td>
                Điện: {inv.newElectric - inv.oldElectric} kWh | Nước: {inv.newWater - inv.oldWater} m³
              </td>
              <td><strong>{formatVND(inv.totalAmount)}</strong></td>
              <td>
                <span className={`inv-badge ${inv.isPaid ? 'paid' : 'unpaid'}`}>
                  {inv.isPaid ? 'Đã thu tiền' : 'Chưa thanh toán'}
                </span>
              </td>
              <td className="inv-actions">
                <button type="button" className="inv-btn" onClick={() => onViewDetail(inv._id)}>
                  Chi tiết
                </button>
                {isLandlord && !inv.isPaid && (
                  <button
                    type="button"
                    className="inv-btn inv-btn-success"
                    onClick={() => onMarkPaid(inv._id)}
                  >
                    Đã thu tiền
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default InvoiceTable;