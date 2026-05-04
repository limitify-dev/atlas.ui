import Nav from "@/components/shared/Nav";
import Footer from "@/components/shared/Footer";
import WaveDivider from "@/components/shared/WaveDivider";
import Hero from "@/components/welcome/Hero";
import StatsBand from "@/components/welcome/StatsBand";
import Features from "@/components/welcome/Features";
import UseCases from "@/components/welcome/UseCases";
import CTABanner from "@/components/welcome/CTABanner";
import "./welcome.css";
import About from "@/components/welcome/About";

export default function WelcomePage() {
  return (
    <div className="welcome-page">
      <Nav />
      <Hero />
      <WaveDivider bg="#F8FAFD" fill="white" />
      <StatsBand />
      <Features />
      <WaveDivider bg="white" fill="#EFF5FB" />
      <UseCases />
      <WaveDivider bg="#EFF5FB" fill="white" flip />
      <About />
      <WaveDivider bg="white" fill="#F8FAFD" />
      <CTABanner />
      <Footer />
    </div>
  );
}
