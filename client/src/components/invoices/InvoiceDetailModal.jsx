import React from 'react';

const formatVND = (n) => (n || 0).toLocaleString('vi-VN') + ' đ';

const InvoiceDetailModal = ({ invoice, onClose }) => {
  if (!invoice) return null;

  const house = invoice.roomId?.houseId || {};
  const rent = invoice.contractId?.monthlyRent || 0;
  const eUsed = invoice.newElectric - invoice.oldElectric;
  const wUsed = invoice.newWater - invoice.oldWater;

  return (
    <div className="inv-modal-bg" onClick={onClose}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Hóa đơn tháng {invoice.month}/{invoice.year} - Phòng {invoice.roomId?.roomNumber}</h3>
        <p>Người thuê: <strong>{invoice.contractId?.tenantId?.fullName}</strong></p>

        <table className="inv-table">
          <tbody>
            <tr>
              <td>Tiền thuê phòng</td>
              <td>{formatVND(rent)}</td>
            </tr>
            <tr>
              <td>Tiền điện ({eUsed} kWh × {formatVND(house.electricPrice || 3500)})</td>
              <td>{formatVND(eUsed * (house.electricPrice || 3500))}</td>
            </tr>
            <tr>
              <td>Tiền nước ({wUsed} m³ × {formatVND(house.waterPrice || 20000)})</td>
              <td>{formatVND(wUsed * (house.waterPrice || 20000))}</td>
            </tr>
            <tr>
              <td>Phí dịch vụ</td>
              <td>{formatVND(house.serviceFee || 0)}</td>
            </tr>
            <tr>
              <td><strong>TỔNG CỘNG</strong></td>
              <td><strong>{formatVND(invoice.totalAmount)}</strong></td>
            </tr>
          </tbody>
        </table>

        <div className="inv-modal-footer">
          <button type="button" className="inv-btn" onClick={() => window.print()}>In PDF</button>
          <button type="button" className="inv-btn inv-btn-primary" onClick={onClose}>Đóng</button>
        </div>
      </div>
    </div>
  );
};

export default InvoiceDetailModal;