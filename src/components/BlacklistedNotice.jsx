import './BlacklistedNotice.css';

export default function BlacklistedNotice() {
  return (
    <div className="blacklisted-card">
      <h2 className="blacklisted-title">Account Blacklisted</h2>
      <p className="blacklisted-text">
        Error: Please contact adminitrator for more details
      </p>
    </div>
  );
}
