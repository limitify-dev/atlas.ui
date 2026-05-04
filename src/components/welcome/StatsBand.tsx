import { stats } from "@/constants/welcome";

export default function StatsBand() {
  return (
    <section className="stats-section">
      <div className="stats-layout section-container">
        <div className="stats-intro">
          <p className="atlas-font stats-intro-text">
            Everything You Need
            <br />
            in <span style={{ color: "#427AB5" }}>One Place</span>
          </p>
        </div>
        <div className="stats-grid">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="stat-card"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className="atlas-font stat-value">{s.value}</div>
              <div className="body-font stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
