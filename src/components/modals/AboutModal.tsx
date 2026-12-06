import Modal from './Modal';
import { Link } from 'react-router-dom';
import FeedbackForm from '@/components/FeedbackForm';

export default function AboutModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="About GrazingTrack"
      onClose={onClose}
      footer={
        <button className="btn-primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <p>Manage pasture fields, grazing activity, rotation plans and local weather forecasts.</p>
      <p style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
        Farm records are saved on this device and can sync with your account when connected.
      </p>
      <section className="about-legal-section" aria-labelledby="about-legal-title">
        <h2 id="about-legal-title">Legal and privacy</h2>
        <p>Review how the demo handles information and the terms for using it.</p>
        <nav className="about-legal-links" aria-label="Legal information">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Use</Link>
        </nav>
      </section>
      <section className="about-feedback-section" aria-labelledby="about-feedback-title">
        <h2 id="about-feedback-title">Help improve GrazeTrack</h2>
        <p>Share a review or tell us what went wrong.</p>
        <FeedbackForm />
      </section>
    </Modal>
  );
}
