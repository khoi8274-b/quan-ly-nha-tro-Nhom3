const formatVND = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);

const RevenueChart = ({ monthlyRevenue = [], year }) => {
  const maxRevenue = Math.max(...monthlyRevenue.map((item) => item.revenue), 1);

  return (
    <section className="m6-card">
      <div className="m6-chart-header">
        <h2 className="m6-section-title">Biểu đồ doanh thu 12 tháng năm {year}</h2>
        <span className="m6-chart-unit">Đơn vị: VNĐ (Hóa đơn đã thanh toán)</span>
      </div>

      <div className="m6-chart-container" role="img" aria-label={`Biểu đồ doanh thu năm ${year}`}>
        {monthlyRevenue.map(({ month, revenue, paidInvoicesCount }) => {
          const heightPercent = revenue > 0 ? Math.max((revenue / maxRevenue) * 100, 4) : 0;
          return (
            <div key={month} className="m6-bar-col">
              <div className="m6-bar-track">
                <div
                  className="m6-bar-fill"
                  style={{ height: `${heightPercent}%` }}
                  title={`Tháng ${month}/${year}: ${formatVND(revenue)} (${paidInvoicesCount} hóa đơn)`}
                >
                  {revenue > 0 && (
                    <span className="m6-bar-tooltip">
                      {(revenue / 1_000_000).toFixed(1)}tr
                    </span>
                  )}
                </div>
              </div>
              <span className="m6-bar-label">T{month}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default RevenueChart;
