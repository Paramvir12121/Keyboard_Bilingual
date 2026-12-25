import Button from 'react-bootstrap/Button';

// Shown when a page crashes or can't be downloaded. The second also happens in a tab that was
// open during a new release, because the old files are gone; reloading fixes it.
const ErrorPage = () => (
    <div className="message-page" role="alert">
        <h1>This Page Didn&apos;t Load</h1>
        <p>Check your connection, then reload the page.</p>
        <Button onClick={() => window.location.reload()}>Reload Page</Button>
    </div>
);

export default ErrorPage;
