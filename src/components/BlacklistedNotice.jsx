import Button from './src/components/Button';
import './BlacklistedNotice.css';

export default function BlacklistedNotice({ backTo = '/dashboard' }) {
  return (
    <div className="blacklisted-card">
      <h2 className="blacklisted-title headline-sm">Account Blacklisted</h2>
      <p className="blacklisted-text body-md">
        Your account status is currently <strong>BLACKLISTED</strong>. You cannot book
        appointments online. Please contact the TCM clinic for assistance.
      </p>

      {backTo && (
        <div className="blacklisted-actions">
          <Button to={backTo} variant="outline" size="sm">
            Back to Dashboard
          </Button>
        </div>
      )}
    </div>
  );
}
