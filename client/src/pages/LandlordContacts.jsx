import React, { useState, useEffect } from 'react';
import '../styles/GuestPortal.css';

const API_URL = 'http://localhost:5000/api';

export default function LandlordContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/contacts`)
      .then((res) => res.json())
      .then((json) => setContacts(json.data || []))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id, status) => {
    const res = await fetch(`${API_URL}/contacts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok) {
      setContacts((prev) => prev.map((c) => (c._id === id ? json.data : c)));
    }
  };

  return (
    <div className="gp-container">
      <h1 className="gp-title">Danh Sách Khách Liên Hệ</h1>

      {loading ? (
        <p className="gp-status">Đang tải...</p>
      ) : contacts.length === 0 ? (
        <p className="gp-status">Chưa có liên hệ nào.</p>
      ) : (
        <div className="gp-table-wrap">
          <table className="gp-table">
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Số điện thoại</th>
                <th>Phòng</th>
                <th>Lời nhắn</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c._id}>
                  <td>{c.fullName}</td>
                  <td>{c.phone}</td>
                  <td>{c.roomId?.name || 'N/A'}</td>
                  <td>{c.message}</td>
                  <td>
                    <select
                      value={c.status}
                      onChange={(e) => updateStatus(c._id, e.target.value)}
                    >
                      <option value="pending">Chờ xử lý</option>
                      <option value="contacted">Đã liên hệ</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
