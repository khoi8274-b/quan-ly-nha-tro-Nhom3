import React, { useState, useEffect } from 'react';
import BulkMeterForm from '../components/invoices/BulkMeterForm';
import InvoiceTable from '../components/invoices/InvoiceTable';
import InvoiceDetailModal from '../components/invoices/InvoiceDetailModal';
import './InvoicePage.css';

const API = 'http://localhost:5000/api/invoices';

const InvoicePage = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token') || '';
  const isLandlord = user.role === 'landlord';
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [tab, setTab] = useState(isLandlord ? 'bulk' : 'list');

  const [rows, setRows] = useState([]);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [invoices, setInvoices] = useState([]);
  const [detail, setDetail] = useState(null);
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setNotice('');
    try {
      const url = tab === 'bulk' && isLandlord
        ? `${API}/prepare?month=${month}&year=${year}`
        : `${API}?month=${month}&year=${year}`;
      const res = await fetch(url, { headers });
      const json = await res.json();
      if (!res.ok) return setNotice(json.message);

      if (tab === 'bulk' && isLandlord) {
        setRows(json.data);
        const init = {};
        json.data.forEach((r) => {
          init[r.roomId] = { oldElectric: r.oldElectric, newElectric: '', oldWater: r.oldWater, newWater: '' };
        });
        setValues(init);
        setErrors({});
      } else {
        setInvoices(json.data);
      }
    } catch {
      setNotice('Không kết nối được máy chủ.');
    }
  };

  useEffect(() => {
    loadData();
  }, [month, year, tab]);

  const handleInputChange = (roomId, field, val) => {
    const updated = { ...values[roomId], [field]: val };
    setValues((prev) => ({ ...prev, [roomId]: updated }));

    const errs = [];
    if (updated.newElectric !== '' && Number(updated.newElectric) < Number(updated.oldElectric)) {
      errs.push('Điện mới < điện cũ.');
    }
    if (updated.newWater !== '' && Number(updated.newWater) < Number(updated.oldWater)) {
      errs.push('Nước mới < nước cũ.');
    }
    setErrors((prev) => ({ ...prev, [roomId]: errs.join(' ') }));
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    const clientErrs = {};
    const records = [];

    rows.filter((r) => !r.alreadyBilled).forEach((r) => {
      const v = values[r.roomId] || {};
      if (v.newElectric === '' && v.newWater === '') return;

      const errs = [];
      if (v.newElectric === '' || Number(v.newElectric) < Number(v.oldElectric)) {
        errs.push('Chỉ số điện mới không hợp lệ.');
      }
      if (v.newWater === '' || Number(v.newWater) < Number(v.oldWater)) {
        errs.push('Chỉ số nước mới không hợp lệ.');
      }

      if (errs.length) clientErrs[r.roomId] = errs.join(' ');
      else records.push({ roomId: r.roomId, ...v });
    });

    if (Object.keys(clientErrs).length) return setErrors(clientErrs);
    if (!records.length) return setNotice('Bạn chưa nhập số mới cho phòng nào.');

    const res = await fetch(`${API}/bulk`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ month, year, records }),
    });
    const json = await res.json();
    if (!res.ok) {
      if (json.rowErrors) setErrors(json.rowErrors);
      return setNotice(json.message);
    }
    setNotice(json.message);
    loadData();
  };

  const handleViewDetail = async (id) => {
    const res = await fetch(`${API}/${id}`, { headers });
    const json = await res.json();
    if (!res.ok) return setNotice(json.message);
    setDetail(json.data);
  };

  const handleMarkPaid = async (id) => {
    const res = await fetch(`${API}/${id}/pay`, { method: 'PATCH', headers });
    const json = await res.json();
    if (!res.ok) return setNotice(json.message);
    setInvoices((prev) => prev.map((inv) => (inv._id === id ? { ...inv, isPaid: true } : inv)));
  };

  return (
    <main className="inv-wrap">
      <header className="inv-flex-between">
        <h2>{isLandlord ? 'Chốt Điện Nước & Hóa Đơn' : 'Hóa Đơn Của Tôi'}</h2>
        <div className="inv-actions">
          <label>
            Tháng:{' '}
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Năm:{' '}
            <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {isLandlord && (
        <div className="inv-tabs">
          <button
            type="button"
            className={`inv-btn ${tab === 'bulk' ? 'inv-btn-primary' : ''}`}
            onClick={() => setTab('bulk')}
          >
            Nhập chỉ số
          </button>
          <button
            type="button"
            className={`inv-btn ${tab === 'list' ? 'inv-btn-primary' : ''}`}
            onClick={() => setTab('list')}
          >
            Danh sách hóa đơn
          </button>
        </div>
      )}

      {notice && <p className="inv-notice">{notice}</p>}

      {tab === 'bulk' && isLandlord ? (
        <BulkMeterForm
          rows={rows}
          values={values}
          errors={errors}
          onChange={handleInputChange}
          onSubmit={handleBulkSubmit}
        />
      ) : (
        <section className="inv-card">
          <InvoiceTable
            invoices={invoices}
            isLandlord={isLandlord}
            onViewDetail={handleViewDetail}
            onMarkPaid={handleMarkPaid}
          />
        </section>
      )}

      <InvoiceDetailModal invoice={detail} onClose={() => setDetail(null)} />
    </main>
  );
};

export default InvoicePage;