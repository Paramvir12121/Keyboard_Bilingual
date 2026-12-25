import React,{useState} from 'react'
import Cookies from 'js-cookie'
import baseApi from '../../hooks/baseApi';
import {Link} from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Card from 'react-bootstrap/Card';
import { useNavigate } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import SucessMessage from "../../components/common/SuccessMessage";
// import Cookies from 'js-cookie';

const ForgotPasswordEmail = () => {
    const [email, setEmail] = useState('');
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        // The next page needs one of the two, so an old value of the other must go
        Cookies.set('forgot_password_email', email);
        Cookies.remove('forgot_password_username');
        setError(null);
        setMessage(null);
        try {
            const api = baseApi();
            const response = await api.post('/auth/reset_forgotten_password_request', {email: email}, {withCredentials: true});
            if (response.status === 201) {
                setMessage(response.data.message);
                setTimeout(() => navigate('/reset-password-confirm'), 2000);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'An error occurred! Please try again after some time.');
    }
}
  return (
    <>
    <Card className="shadow p-4">
        <div className='text-center'>
            <h3>Forgot Password? Recover Your Account with Email</h3>
        </div>
            <div className="row mb-3 text-center">
            <div className="col-4"></div>
            <Form className="col-4" onSubmit={handleSubmit}>
                <Form.Group controlId="Email">
                    <Form.Control placeholder="Enter your email" type="email" required value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
                </Form.Group>
                <Card.Footer>
                    Don't have an account?<Link to="/signup">Signup</Link> here!
                </Card.Footer>
                  <button type="submit">Request Code</button>
                  {error ? <ErrorMessage message={error} /> : message && <SucessMessage message={message} />}
              </Form>
              <div className="col-4"></div>
              </div>
                </Card>
              </>
  )
}

export default ForgotPasswordEmail