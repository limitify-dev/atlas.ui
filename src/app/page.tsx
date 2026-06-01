import Nav from "@/components/shared/Nav";
import Footer from "@/components/shared/Footer";
import WaveDivider from "@/components/shared/WaveDivider";
import Hero from "@/components/welcome/Hero";
import StatsBand from "@/components/welcome/StatsBand";
import Solutions from "@/components/welcome/Solutions";
import HowItWorks from "@/components/welcome/HowItWorks";
import CTABanner from "@/components/welcome/CTABanner";
import "./welcome.css";
import About from "@/components/welcome/About";

export default function WelcomePage() {
  return (
    <div className="welcome-page">
      <Nav />
      <Hero />
      <StatsBand />
      <Solutions />
      <HowItWorks />
      <About />
      <CTABanner />
      <Footer />
    </div>
  );
}
