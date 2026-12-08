import React from 'react';

const BulkMeterForm = ({ rows, values, errors, onChange, onSubmit }) => {
  if (!rows.length) return <p className="inv-empty">Chưa có phòng nào đang thuê để chốt số.</p>;

  return (
    <form className="inv-card" onSubmit={onSubmit}>
      <div className="inv-flex-between">
        <h3>Bảng chốt chỉ số điện nước</h3>
        <button type="submit" className="inv-btn inv-btn-primary">Lưu & Xuất hóa đơn</button>
      </div>

      <div className="inv-table-wrap">
        <table className="inv-table">
          <thead>
            <tr>
              <th>Phòng</th>
              <th>Người thuê</th>
              <th>Điện cũ</th>
              <th>Điện mới</th>
              <th>Nước cũ</th>
              <th>Nước mới</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const val = values[r.roomId] || {};
              const err = errors[r.roomId];
              return (
                <React.Fragment key={r.roomId}>
                  <tr className={err ? 'inv-row-err' : ''}>
                    <td><strong>{r.roomNumber}</strong></td>
                    <td>{r.tenantName}</td>
                    <td>
                      <input
                        type="number"
                        className="inv-input"
                        aria-label={`Điện cũ ${r.roomNumber}`}
                        disabled={r.alreadyBilled}
                        value={val.oldElectric ?? r.oldElectric}
                        onChange={(e) => onChange(r.roomId, 'oldElectric', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="inv-input"
                        placeholder="Số mới"
                        aria-label={`Điện mới ${r.roomNumber}`}
                        disabled={r.alreadyBilled}
                        value={val.newElectric ?? ''}
                        onChange={(e) => onChange(r.roomId, 'newElectric', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="inv-input"
                        aria-label={`Nước cũ ${r.roomNumber}`}
                        disabled={r.alreadyBilled}
                        value={val.oldWater ?? r.oldWater}
                        onChange={(e) => onChange(r.roomId, 'oldWater', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="inv-input"
                        placeholder="Số mới"
                        aria-label={`Nước mới ${r.roomNumber}`}
                        disabled={r.alreadyBilled}
                        value={val.newWater ?? ''}
                        onChange={(e) => onChange(r.roomId, 'newWater', e.target.value)}
                      />
                    </td>
                    <td>{r.alreadyBilled ? 'Đã chốt' : 'Chưa chốt'}</td>
                  </tr>
                  {err && (
                    <tr className="inv-err-msg">
                      <td colSpan="7">⚠ {r.roomNumber}: {err}</td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </form>
  );
};

export default BulkMeterForm;