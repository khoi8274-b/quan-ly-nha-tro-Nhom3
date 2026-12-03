import React, { useState, useEffect } from 'react';
import useDebounce from '../hooks/useDebounce';
import '../styles/GuestPortal.css';

const API_URL = 'http://localhost:5000/api';

export default function GuestPortal() {
  // Bộ lọc & phân trang
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minArea, setMinArea] = useState('');
  const [maxArea, setMaxArea] = useState('');
  const [page, setPage] = useState(1);

  // Áp dụng custom hook useDebounce cho ô tìm kiếm
  const debouncedSearch = useDebounce(search, 500);

  // Dữ liệu phòng
  const [rooms, setRooms] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form liên hệ thuê phòng
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [form, setForm] = useState({ fullName: '', phone: '', message: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

  // Reset về trang 1 khi thay đổi bộ lọc
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, minPrice, maxPrice, minArea, maxArea]);

  // Gọi API lấy phòng trống theo bộ lọc & phân trang
  useEffect(() => {
    const fetchRooms = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page, limit: 6 });
        if (debouncedSearch) params.append('search', debouncedSearch);
        if (minPrice) params.append('minPrice', minPrice);
        if (maxPrice) params.append('maxPrice', maxPrice);
        if (minArea) params.append('minArea', minArea);
        if (maxArea) params.append('maxArea', maxArea);

        const res = await fetch(`${API_URL}/public/rooms?${params}`);
        const json = await res.json();
        setRooms(json.data || []);
        setTotalPages(json.pagination?.totalPages || 1);
      } catch (err) {
        console.error('Lỗi tải phòng:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, [debouncedSearch, minPrice, maxPrice, minArea, maxArea, page]);

  // Kiểm tra lỗi form liên hệ
  const validate = () => {
    const newErrors = {};
    if (!form.fullName.trim()) newErrors.fullName = 'Vui lòng nhập họ tên';
    if (!/^(0|\+84)[0-9]{9}$/.test(form.phone.trim())) {
      newErrors.phone = 'Số điện thoại không hợp lệ (VD: 0912345678)';
    }
    if (!form.message.trim()) newErrors.message = 'Vui lòng nhập lời nhắn';
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      const res = await fetch(`${API_URL}/public/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, roomId: selectedRoom._id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      setNotice('Gửi lời nhắn thành công! Chủ trọ sẽ sớm liên hệ lại.');
      setForm({ fullName: '', phone: '', message: '' });
    } catch (err) {
      setNotice(err.message || 'Gửi thất bại, vui lòng thử lại.');
    }
  };

  const openModal = (room) => {
    setSelectedRoom(room);
    setForm({ fullName: '', phone: '', message: `Mình muốn hỏi thuê ${room.name}.` });
    setErrors({});
    setNotice('');
  };

  return (
    <div className="gp-container">
      <h1 className="gp-title">Danh Sách Phòng Trọ Trống</h1>

      {/* Bộ lọc tìm kiếm */}
      <div className="gp-filters">
        <div className="gp-field">
          <label htmlFor="search">Tìm kiếm</label>
          <input
            id="search"
            type="text"
            placeholder="Tên phòng, mô tả..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="gp-field">
          <label htmlFor="minPrice">Giá từ (VNĐ)</label>
          <input
            id="minPrice"
            type="number"
            placeholder="1500000"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </div>

        <div className="gp-field">
          <label htmlFor="maxPrice">Giá đến (VNĐ)</label>
          <input
            id="maxPrice"
            type="number"
            placeholder="5000000"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>

        <div className="gp-field">
          <label htmlFor="minArea">Diện tích từ (m²)</label>
          <input
            id="minArea"
            type="number"
            placeholder="15"
            value={minArea}
            onChange={(e) => setMinArea(e.target.value)}
          />
        </div>

        <div className="gp-field">
          <label htmlFor="maxArea">Diện tích đến (m²)</label>
          <input
            id="maxArea"
            type="number"
            placeholder="40"
            value={maxArea}
            onChange={(e) => setMaxArea(e.target.value)}
          />
        </div>
      </div>

      {/* Danh sách thẻ phòng */}
      {loading ? (
        <p className="gp-status">Đang tải danh sách phòng...</p>
      ) : rooms.length === 0 ? (
        <p className="gp-status">Không tìm thấy phòng trống phù hợp.</p>
      ) : (
        <div className="gp-grid">
          {rooms.map((room) => (
            <div key={room._id} className="gp-card">
              <h3>{room.name}</h3>
              <p className="gp-price">{Number(room.price).toLocaleString('vi-VN')} đ/tháng</p>
              <p className="gp-meta">Diện tích: {room.area} m²</p>
              <p className="gp-desc">{room.description || 'Phòng sạch sẽ, thoáng mát.'}</p>
              <button className="gp-btn" onClick={() => openModal(room)}>
                Liên hệ thuê phòng
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Phân trang */}
      <div className="gp-pagination">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Trước
        </button>
        <span>
          Trang {page} / {totalPages}
        </span>
        <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          Sau
        </button>
      </div>

      {/* Modal Form liên hệ */}
      {selectedRoom && (
        <div className="gp-modal-bg" onClick={() => setSelectedRoom(null)}>
          <div className="gp-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Liên hệ thuê: {selectedRoom.name}</h2>

            {notice && <p className="gp-notice">{notice}</p>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="gp-field">
                <label htmlFor="fullName">Họ và tên *</label>
                <input
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
                {errors.fullName && <span className="gp-error">{errors.fullName}</span>}
              </div>

              <div className="gp-field">
                <label htmlFor="phone">Số điện thoại *</label>
                <input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                {errors.phone && <span className="gp-error">{errors.phone}</span>}
              </div>

              <div className="gp-field">
                <label htmlFor="message">Lời nhắn *</label>
                <textarea
                  id="message"
                  rows="3"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
                {errors.message && <span className="gp-error">{errors.message}</span>}
              </div>

              <div className="gp-modal-actions">
                <button type="button" className="gp-btn-cancel" onClick={() => setSelectedRoom(null)}>
                  Đóng
                </button>
                <button type="submit" className="gp-btn">
                  Gửi liên hệ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
