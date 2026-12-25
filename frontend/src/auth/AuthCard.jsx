import Card from 'react-bootstrap/Card';

/** The card in the middle of every sign-in and password page. */
const AuthCard = ({ title, children }) => (
    <div className="auth-page">
        <Card className="auth-card shadow">
            <Card.Body>
                <h1 className="h2 text-center mb-4">{title}</h1>
                {children}
            </Card.Body>
        </Card>
    </div>
);

export default AuthCard;
