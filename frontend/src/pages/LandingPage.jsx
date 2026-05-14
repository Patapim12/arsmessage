import { Link } from 'react-router-dom';
import { MessageCircle, Mic, Shield, Video } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import Button from '../components/Button.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function LandingPage() {
  return (
    <main className="landing">
      <nav className="landing-nav"><Logo /><div className="row gap"><ThemeToggle /><Link to="/login">Login</Link><Link to="/register"><Button>Get started</Button></Link></div></nav>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Local-first real-time messenger</span>
          <h1>ArsMessage brings private, modern chat to your own machine.</h1>
          <p>Register users, create chats, send text, media, voice messages, and circular video notes with a clean responsive interface.</p>
          <div className="row gap"><Link to="/register"><Button size="lg">Create account</Button></Link><Link to="/login"><Button variant="soft" size="lg">Sign in</Button></Link></div>
        </div>
        <div className="hero-card">
          <div className="mock-sidebar"><span /><span /><span /></div>
          <div className="mock-chat"><b>ArsMessage</b><p className="bubble-demo left">Clean, fast, and local.</p><p className="bubble-demo right">Voice and media are ready.</p><div className="mock-input" /></div>
        </div>
      </section>
      <section className="feature-grid">
        <article><MessageCircle /><h3>Real-time chats</h3><p>Socket.IO channels keep active conversations live.</p></article>
        <article><Mic /><h3>Voice messages</h3><p>Browser MediaRecorder captures and uploads local audio.</p></article>
        <article><Video /><h3>Video circles</h3><p>Record compact circular video notes with camera and mic.</p></article>
        <article><Shield /><h3>Privacy controls</h3><p>Manage online status, last seen, profile photo, and message permissions.</p></article>
      </section>
    </main>
  );
}
