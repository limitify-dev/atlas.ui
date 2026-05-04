import Link from "next/link";

export default function CTABanner() {
  return (
    <section className="cta-section">
      <div className="cta-banner">
        <div
          style={{
            position: "absolute",
            right: -60,
            top: -60,
            width: 280,
            height: 280,
            borderRadius: "50%",
            background: "rgba(66,122,181,0.2)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 200,
            bottom: -80,
            width: 200,
            height: 200,
            borderRadius: "50%",
            background: "rgba(247,221,125,0.1)",
          }}
        />

        <div style={{ position: "relative", zIndex: 1 }}>
          <h2
            className="atlas-font"
            style={{
              fontSize: "clamp(28px, 3vw, 44px)",
              fontWeight: 900,
              color: "white",
              letterSpacing: "-1px",
              marginBottom: 12,
            }}
          >
            One Platform.
            <br />
            <span style={{ color: "#F7DD7D" }}>Limitless Growth.</span>
          </h2>
          <p
            className="body-font"
            style={{
              color: "rgba(255,255,255,0.55)",
              fontSize: 16,
              fontWeight: 300,
            }}
          >
            Bring students, facilitators, and parents together in one seamless
            experience.
          </p>
        </div>

        <div
          style={{ position: "relative", zIndex: 1 }}
          className="flex flex-wrap gap-3"
        >
          <Link
            href="/get-started?intent=enroll-now"
            className="btn-primary btn-primary-lg"
          >
            <span>Enroll Now</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
