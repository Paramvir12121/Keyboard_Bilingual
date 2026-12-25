/** Good news doesn't interrupt what a screen reader is saying; an ErrorMessage does. */
const SuccessMessage = ({ message }) => (
    message ? <div className="alert alert-success" role="status">{message}</div> : null
);

export default SuccessMessage;
